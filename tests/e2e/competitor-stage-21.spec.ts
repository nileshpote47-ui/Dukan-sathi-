import { expect, test } from '@playwright/test'
import { apiClientFor, cleanupBusinesses, hasTestUsers, HIDDEN_FEATURE, customerExtrasShown, login, resetBusiness, trackPageErrors, users } from './helpers'

/*
 * Competitor features, stage 21 (owner's choice 2026-12-15): customer groups on "माझे ग्राहक" (Lite and Pro). Each
 * customer can be in one group of the owner's own words; chips show one group at a time; an offer can go to one group,
 * one customer at a time from the owner's own WhatsApp; a group can be renamed (joining another) or removed (its
 * customers stay). The group name is never sent to customers. Hidden since feature cleanup stage 1.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })
test.skip(!hasTestUsers, 'Set E2E_USER_* (see tests/e2e/README.md)')
test.skip(!customerExtrasShown, HIDDEN_FEATURE)

const SHOP = 'Shree Ganesh Kirana'
const saved = { timeout: 20_000 }

test.beforeAll(async () => {
  await cleanupBusinesses(users.a, users.b)
  await resetBusiness(users.a, SHOP, 'grocery')
  await resetBusiness(users.b, 'Other Shop', 'grocery')
})

test.afterAll(async () => {
  await cleanupBusinesses(users.a, users.b)
})

test('a group is chosen with one tap or typed, shown under each customer, and counted on the chips', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers')
  // No groups yet: no group chips.
  await expect(page.getByRole('navigation', { name: 'Show a group' })).toHaveCount(0)

  const add = page.locator('details').filter({ hasText: 'Add one customer' })
  await add.getByText('Add one customer').click()
  await expect(add.getByText('Only you see it: it is not a WhatsApp group.')).toBeVisible()
  await expect(add.getByRole('button', { name: 'No group' })).toHaveAttribute('aria-pressed', 'true')
  await add.getByLabel('Name').fill('Asha')
  await add.getByLabel('WhatsApp number').fill('98220 12345')
  await add.getByRole('button', { name: 'Farmers', exact: true }).click()
  await expect(add.getByLabel('Or type a new group')).toHaveValue('Farmers')
  await expect(add.getByRole('button', { name: 'Farmers', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await add.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  await add.getByRole('button', { name: 'Add customer' }).click()
  const asha = page.getByRole('listitem', { name: 'Asha' })
  await expect(asha.getByText('Group: Farmers')).toBeVisible(saved)

  // The form comes back empty ("No group"); the new group is now one of the shop's chips.
  await expect(add.getByLabel('Or type a new group')).toHaveValue('')
  await add.getByLabel('Name').fill('Ravi')
  await add.getByLabel('WhatsApp number').fill('98765 00000')
  await add.getByRole('checkbox', { name: /agreed to receive offers/ }).check()
  await add.getByRole('button', { name: 'Add customer' }).click()
  const ravi = page.getByRole('listitem', { name: 'Ravi' })
  await expect(ravi).toBeVisible(saved)
  await expect(ravi.getByText(/^Group:/)).toHaveCount(0)

  // A new group typed when changing a customer; spaces are tidied.
  await ravi.getByText('Change name, group, birthday or last visit').click()
  await expect(ravi.getByRole('button', { name: 'No group' })).toHaveAttribute('aria-pressed', 'true')
  await ravi.getByLabel('Or type a new group').fill('  Milk   buyers ')
  await ravi.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved.')).toBeVisible(saved)
  await expect(ravi.getByText('Group: Milk buyers')).toBeVisible(saved)

  // One more without a group, and one in Farmers who said no (added the way the database allows).
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('whatsapp_contacts').insert([
    { business_id: shop!.id, phone_e164: '+919890011111', name: 'Meena', opt_in_source: 'in_person' },
    {
      business_id: shop!.id,
      phone_e164: '+919123456789',
      name: 'Said no',
      opt_in_source: 'in_person',
      opted_out_at: new Date().toISOString(),
      opted_out_by: 'owner',
      customer_group: 'Farmers',
    },
  ])
  expect(error).toBeNull()
  // A typed name that matches a group the shop has (any letter case) joins it.
  await page.reload()
  const meena = page.getByRole('listitem', { name: 'Meena' })
  await meena.getByText('Change name, group, birthday or last visit').click()
  await expect(meena.getByRole('button', { name: 'Farmers', exact: true })).toBeVisible()
  await meena.getByLabel('Or type a new group').fill('MILK BUYERS')
  await meena.getByRole('button', { name: 'Save' }).click()
  await expect(meena.getByText('Group: Milk buyers')).toBeVisible(saved)
  await meena.getByText('Change name, group, birthday or last visit').click()
  await meena.getByRole('button', { name: 'No group' }).click()
  await meena.getByRole('button', { name: 'Save' }).click()
  await expect(meena.getByText(/^Group:/)).toHaveCount(0, saved)

  const chips = page.getByRole('navigation', { name: 'Show a group' })
  await expect(chips.getByRole('link')).toHaveText(['Everyone (4)', 'Farmers (2)', 'Milk buyers (1)', 'No group (1)'])
  await expect(chips.getByRole('link', { name: 'Everyone (4)' })).toHaveAttribute('aria-current', 'page')

  const { data: rows } = await a.client.from('whatsapp_contacts').select('name, customer_group').order('name')
  expect(rows).toEqual([
    { name: 'Asha', customer_group: 'Farmers' },
    { name: 'Meena', customer_group: null },
    { name: 'Ravi', customer_group: 'Milk buyers' },
    { name: 'Said no', customer_group: 'Farmers' },
  ])
  // The database refuses an untidy name too.
  const { error: untidy } = await a.client.from('whatsapp_contacts').update({ customer_group: ' Farmers' }).eq('name', 'Meena')
  expect(untidy?.code).toBe('23514')
  expect(errors).toEqual([])
})

test('one group at a time: the list, the offer link, and the send list opened on that group', async ({ page }) => {
  const errors = trackPageErrors(page)
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>WhatsApp</p>' }))
  await login(page, users.a, '/dashboard/customers')
  const chips = page.getByRole('navigation', { name: 'Show a group' })
  await chips.getByRole('link', { name: 'Farmers (2)' }).click()
  await expect(page).toHaveURL(/\/dashboard\/customers\?group=Farmers$/)
  await expect(chips.getByRole('link', { name: 'Farmers (2)' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('listitem', { name: 'Asha' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Said no' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Ravi' })).toHaveCount(0)
  await expect(page.getByRole('listitem', { name: 'Meena' })).toHaveCount(0)

  await chips.getByRole('link', { name: 'No group (1)' }).click()
  await expect(page).toHaveURL(/\?ungrouped=1$/)
  await expect(page.getByRole('listitem', { name: 'Meena' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Asha' })).toHaveCount(0)
  // Only a named group gets the offer link and the rename/remove fold.
  await expect(page.getByRole('link', { name: /^Send an offer to .+ \(\d+\)$/ })).toHaveCount(0)
  await expect(page.getByText(/^Rename or remove the group/)).toHaveCount(0)

  await page.goto('/dashboard/customers?group=farmers')
  // Only customers who still want messages are counted for the offer.
  const offer = page.getByRole('link', { name: 'Send an offer to Farmers (1)' })
  await expect(offer).toHaveAttribute('href', '/dashboard/customers/send?group=Farmers')
  await offer.click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const who = page.getByRole('group', { name: 'Who should get it?' })
  await expect(who.getByRole('button')).toHaveText(['Everyone (3)', 'Farmers (1)', 'Milk buyers (1)', 'No group (1)'])
  await expect(who.getByRole('button', { name: 'Farmers (1)' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('0 of 1 done')).toBeVisible()

  await page.getByLabel('Message', { exact: true }).fill('Seeds have arrived.')
  const send = page.getByRole('link', { name: 'Send to Asha on WhatsApp' })
  await expect(send).toBeVisible()
  await expect(page.getByRole('link', { name: /Send to (Ravi|Meena)/ })).toHaveCount(0)
  // The group name never goes to the customer.
  const message = decodeURIComponent((await send.getAttribute('href'))!.split('?text=')[1])
  expect(message).toContain('Seeds have arrived.')
  expect(message).not.toMatch(/Farmers|group/i)
  const [popup] = await Promise.all([page.waitForEvent('popup'), send.click()])
  await popup.close()
  await expect(page.getByText('1 of 1 done')).toBeVisible()

  // The chips switch the list; the ticks stay with the message.
  await who.getByRole('button', { name: 'Milk buyers (1)' }).click()
  await expect(page.getByRole('link', { name: 'Send to Ravi on WhatsApp' })).toBeVisible()
  await expect(page.getByText('0 of 1 done')).toBeVisible()
  await who.getByRole('button', { name: 'Everyone (3)' }).click()
  await expect(page.getByText('1 of 3 done')).toBeVisible()
  // A link to a group the shop does not have opens everyone.
  await page.goto('/dashboard/customers/send?group=Nobody')
  await expect(page.getByRole('group', { name: 'Who should get it?' }).getByRole('button', { name: 'Everyone (3)' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  expect(errors).toEqual([])
})

test('the item list sends to one group too', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client
    .from('business_offerings')
    .insert({ business_id: shop!.id, owner_id: a.userId, name: 'Sugar', kind: 'PRODUCT', price_text: '₹44/kg', sort_order: 0 })
  expect(error).toBeNull()
  await login(page, users.a, '/dashboard/ready/list')
  const who = page.getByRole('group', { name: 'Who should get it?' })
  await who.getByRole('button', { name: 'Farmers (1)' }).click()
  await expect(page.getByRole('link', { name: 'Send to Asha on WhatsApp' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Send to (Ravi|Meena)/ })).toHaveCount(0)
})

test('a group can get a new name (joining another group) or be removed; its customers stay', async ({ page }) => {
  const errors = trackPageErrors(page)
  await login(page, users.a, '/dashboard/customers?group=Milk%20buyers')
  await page.getByText('Rename or remove the group “Milk buyers”').click()
  await page.getByLabel('New name for the group').fill('  farmers ')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByText('Group renamed.')).toBeVisible(saved)
  await expect(page).toHaveURL(/\?group=farmers$/)
  const chips = page.getByRole('navigation', { name: 'Show a group' })
  await expect(chips.getByRole('link')).toHaveText(['Everyone (4)', 'Farmers (3)', 'No group (1)'], saved)
  await expect(page.getByRole('listitem', { name: 'Ravi' }).getByText('Group: Farmers')).toBeVisible()

  const a = await apiClientFor(users.a)
  const { data: renamed } = await a.client.from('whatsapp_contacts').select('name, customer_group').order('name')
  expect(renamed).toEqual([
    { name: 'Asha', customer_group: 'Farmers' },
    { name: 'Meena', customer_group: null },
    { name: 'Ravi', customer_group: 'Farmers' },
    { name: 'Said no', customer_group: 'Farmers' },
  ])

  await page.getByText('Rename or remove the group “Farmers”').click()
  await expect(page.getByText('The customers stay in your list; only this group goes.')).toBeVisible()
  await page.getByRole('button', { name: 'Remove this group' }).click()
  await page.getByRole('button', { name: 'Yes, remove the group' }).click()
  await expect(page.getByText('Group removed. The customers are still in your list.')).toBeVisible(saved)
  await expect(page).toHaveURL(/\/dashboard\/customers$/)
  await expect(page.getByRole('navigation', { name: 'Show a group' })).toHaveCount(0, saved)
  for (const name of ['Asha', 'Meena', 'Ravi', 'Said no']) await expect(page.getByRole('listitem', { name })).toBeVisible()
  const { data: removed } = await a.client.from('whatsapp_contacts').select('customer_group')
  expect(removed).toHaveLength(4)
  expect(removed!.every((row) => row.customer_group === null)).toBe(true)
  expect(errors).toEqual([])
})

test('a shop has at most 20 groups', async ({ page }) => {
  const a = await apiClientFor(users.a)
  const { data: shop } = await a.client.from('businesses').select('id').single()
  const { error } = await a.client.from('whatsapp_contacts').insert(
    Array.from({ length: 20 }, (_, i) => ({
      business_id: shop!.id,
      phone_e164: `+9197000000${String(i).padStart(2, '0')}`,
      name: `Group customer ${i + 1}`,
      opt_in_source: 'in_person',
      customer_group: `Group ${i + 1}`,
    })),
  )
  expect(error).toBeNull()

  await login(page, users.a, '/dashboard/customers')
  const meena = page.getByRole('listitem', { name: 'Meena' })
  await meena.getByText('Change name, group, birthday or last visit').click()
  await meena.getByLabel('Or type a new group').fill('Group 21')
  await meena.getByRole('button', { name: 'Save' }).click()
  await expect(meena.getByText('This shop already has as many groups as it can. To make a new one, remove a group or rename one first.')).toBeVisible(saved)
  // An existing group still works.
  await meena.getByLabel('Or type a new group').fill('group 5')
  await meena.getByRole('button', { name: 'Save' }).click()
  await expect(meena.getByText('Group: Group 5')).toBeVisible(saved)

  // With 20 groups, a group of several customers can still get a new name (the database checks the whole change at once).
  await page.goto('/dashboard/customers?group=Group%205')
  await page.getByText('Rename or remove the group “Group 5”').click()
  await page.getByLabel('New name for the group').fill('Group five')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByText('Group renamed.')).toBeVisible(saved)
  await expect(page).toHaveURL(/\?group=Group%20five$/)
  const { data: five } = await a.client.from('whatsapp_contacts').select('name').eq('customer_group', 'Group five').order('name')
  expect(five).toEqual([{ name: 'Group customer 5' }, { name: 'Meena' }])
})

test('another owner sees and changes nothing', async ({ page }) => {
  const b = await apiClientFor(users.b)
  expect((await b.client.from('whatsapp_contacts').select('id')).data).toEqual([])
  const { data: changed } = await b.client.from('whatsapp_contacts').update({ customer_group: 'Taken' }).neq('owner_id', b.userId).select('id')
  expect(changed ?? []).toEqual([])
  await login(page, users.b, '/dashboard/customers?group=Group%205')
  await expect(page.getByText('Group 5')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Show a group' })).toHaveCount(0)
})
