'use client'

import { useState, useTransition } from 'react'
import { useToast } from '@/components/admin/AdminToast'
import { savePartnerCase } from '@/lib/actions/partner-cases'
import type { PartnerEdit } from '@/lib/content/partner-edits'
import type { PartnerCase } from '@/lib/content/supply-chain'

const input = 'mt-1 w-full border border-brand-rule bg-white px-3 py-2.5 text-base outline-none focus:border-brand-primary md:text-sm'
const label = 'block text-sm font-medium text-brand-muted'

function toForm(partner: PartnerEdit) {
  const { name, englishName, industry, url, summary, highlights } = partner
  return { name, englishName, industry, url, summary, highlights: highlights.join('\n') }
}

export default function PartnersManager({ partner }: { partner: PartnerCase }) {
  const { addToast } = useToast()
  const [title, setTitle] = useState(partner.name)
  const [value, setValue] = useState(() => toForm(partner))
  const [pending, startTransition] = useTransition()
  const set = (field: keyof typeof value) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValue({ ...value, [field]: e.target.value })

  function save(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      try {
        const result = await savePartnerCase(partner.key, { ...value, highlights: value.highlights.split('\n') })
        if ('error' in result) return addToast(result.error, 'error')
        setValue(toForm(result.value))
        setTitle(result.value.name)
        addToast('已儲存', 'success')
      } catch {
        addToast('儲存失敗，請檢查網路後再試一次', 'error')
      }
    })
  }

  return (
    <form onSubmit={save} aria-label={title} className="space-y-3 border border-brand-rule bg-brand-raised p-4">
      <h2 className="font-bold">{title}</h2>
      <fieldset disabled={pending} className="space-y-3">
        <label className={label}>
          網址
          <input name="url" className={input} inputMode="url" required value={value.url} onChange={set('url')} />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={label}>
            品牌名稱
            <input name="name" className={input} required maxLength={40} value={value.name} onChange={set('name')} />
          </label>
          <label className={label}>
            副標
            <input name="englishName" className={input} maxLength={60} value={value.englishName} onChange={set('englishName')} />
          </label>
          <label className={label}>
            產業
            <input name="industry" className={input} required maxLength={40} value={value.industry} onChange={set('industry')} />
          </label>
        </div>
        <label className={label}>
          介紹
          <textarea name="summary" className={input} rows={3} required maxLength={400} value={value.summary} onChange={set('summary')} />
        </label>
        <label className={label}>
          重點（一行一個）
          <textarea name="highlights" className={input} rows={4} value={value.highlights} onChange={set('highlights')} />
        </label>
        <button type="submit" className="inline-flex min-h-11 items-center bg-brand-primary px-4 text-sm font-bold text-brand-raised hover:bg-brand-deep disabled:opacity-50">
          {pending ? '儲存中…' : '儲存'}
        </button>
      </fieldset>
    </form>
  )
}
