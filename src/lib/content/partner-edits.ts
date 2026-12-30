import type { PartnerCase } from './supply-chain'

/** The fields the admin can change. Related articles stay in code. */
export type PartnerEdit = Pick<PartnerCase, 'name' | 'englishName' | 'industry' | 'url' | 'summary' | 'highlights'>
export type PartnerEdits = Record<string, PartnerEdit>

const LIMITS = { name: 40, englishName: 60, industry: 40, summary: 400 } as const
const LABELS = { name: '品牌名稱', englishName: '副標', industry: '產業', summary: '介紹' } as const
const MAX_HIGHLIGHTS = 8
const MAX_HIGHLIGHT_CHARS = 120

/** Accepts "tea.example.com" or a full address; only http(s) links to a real domain pass. */
export function normalizePartnerUrl(input: string): string | null {
  const text = input.trim()
  if (!text || /\s/.test(text)) return null
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (!url.hostname.includes('.') || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

export function displayPartnerUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

export function validatePartnerEdit(input: unknown): { value: PartnerEdit } | { error: string } {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const text = (key: string) => (typeof raw[key] === 'string' ? (raw[key] as string).trim() : '')

  const fields = { name: text('name'), englishName: text('englishName'), industry: text('industry'), summary: text('summary') }
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (!fields[key] && key !== 'englishName') return { error: `請填寫${LABELS[key]}` }
    if (fields[key].length > LIMITS[key]) return { error: `${LABELS[key]}最多 ${LIMITS[key]} 字` }
  }
  const url = normalizePartnerUrl(text('url'))
  if (!url) return { error: '網址格式不正確，例如 https://originselect.net' }

  const lines = Array.isArray(raw.highlights) ? raw.highlights : []
  const highlights = [...new Set(lines.filter((line): line is string => typeof line === 'string').map((line) => line.trim()).filter(Boolean))]
  if (highlights.length > MAX_HIGHLIGHTS) return { error: `重點最多 ${MAX_HIGHLIGHTS} 行` }
  if (highlights.some((line) => line.length > MAX_HIGHLIGHT_CHARS)) return { error: `每行重點最多 ${MAX_HIGHLIGHT_CHARS} 字` }

  return { value: { ...fields, url, highlights } }
}

/** Layers saved edits over the originals; a missing or broken edit falls back to the original. */
export function applyPartnerEdits(defaults: PartnerCase[], edits: unknown): PartnerCase[] {
  const saved = (edits && typeof edits === 'object' ? edits : {}) as Record<string, unknown>
  return defaults.map((item) => {
    if (!Object.hasOwn(saved, item.key)) return item
    const result = validatePartnerEdit(saved[item.key])
    return 'value' in result ? { ...item, ...result.value } : item
  })
}
