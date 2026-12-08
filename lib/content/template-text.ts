import type { MessageKey, Messages } from '@/lib/i18n'

/**
 * Content templates are shared database rows whose name, description and call to action are stored in English.
 * Screens show them in the owner's language from the translations (`template.<slug>.name|description|cta`),
 * falling back to the stored English for a template that has no translation yet. The AI prompt keeps the English
 * row (lib/services/ai-content.ts).
 */
function translated(messages: Messages, slug: string, field: 'name' | 'description' | 'cta'): string | undefined {
  return messages[`template.${slug}.${field}` as MessageKey] as string | undefined
}

export function templateName(messages: Messages, template: { slug: string; name: string }): string {
  return translated(messages, template.slug, 'name') ?? template.name
}

export function localizeTemplate<T extends { slug: string; name: string; description?: string | null; default_cta?: string | null }>(
  messages: Messages,
  template: T,
): T {
  return {
    ...template,
    name: templateName(messages, template),
    ...(template.description !== undefined && { description: translated(messages, template.slug, 'description') ?? template.description }),
    ...(template.default_cta !== undefined && template.default_cta !== null && { default_cta: translated(messages, template.slug, 'cta') ?? template.default_cta }),
  }
}

export const localizeTemplates = <T extends { slug: string; name: string; description?: string | null; default_cta?: string | null }>(
  messages: Messages,
  templates: T[],
): T[] => templates.map((template) => localizeTemplate(messages, template))
