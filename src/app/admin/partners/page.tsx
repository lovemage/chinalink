import { getPartnerCases } from '@/lib/queries/partner-cases'
import PartnersManager from './PartnersManager'

export const dynamic = 'force-dynamic'

export default async function AdminPartnersPage() {
  const partners = await getPartnerCases()
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <div>
        <h1 className="text-xl font-bold text-brand-text md:text-2xl">供應鏈推薦</h1>
        <p className="mt-1 text-sm text-brand-muted">
          修改後，
          <a href="/supply-chain" target="_blank" rel="noopener" className="text-link">
            供應鏈推薦頁
          </a>
          和 AI 客服會一起更新。
        </p>
      </div>
      {partners.map((partner) => (
        <PartnersManager key={partner.key} partner={partner} />
      ))}
    </div>
  )
}
