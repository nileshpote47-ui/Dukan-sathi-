/*
 * Yearly plans (competitor features stage 35, owner's choice 2026-12-16: 12 months for the price of 10). Pure: every
 * number comes from the plan row (price_paise, yearly_price_paise), so a price change in the database changes the words.
 */

export interface YearlyOffer {
  /** The yearly price in paise. */
  yearlyPaise: number
  /** What a year costs less than 12 monthly payments (0 when it does not). */
  savingsPaise: number
  /** "12 months for the price of N": only when the yearly price is exactly N monthly prices, N < 12. */
  paidMonths: number | null
}

export function yearlyOffer(plan: { price_paise: number; yearly_price_paise: number | null }): YearlyOffer | null {
  if (plan.yearly_price_paise == null || plan.yearly_price_paise <= 0 || plan.price_paise <= 0) return null
  const months = plan.yearly_price_paise / plan.price_paise
  return {
    yearlyPaise: plan.yearly_price_paise,
    savingsPaise: Math.max(0, plan.price_paise * 12 - plan.yearly_price_paise),
    paidMonths: Number.isInteger(months) && months < 12 ? months : null,
  }
}
