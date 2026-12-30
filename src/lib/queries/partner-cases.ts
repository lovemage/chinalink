import { desc } from 'drizzle-orm'
import { applyPartnerEdits } from '@/lib/content/partner-edits'
import { defaultPartnerCases, type PartnerCase } from '@/lib/content/supply-chain'
import { db } from '@/lib/db'
import { siteSettings } from '@/lib/db/schema'

export async function getPartnerCases(): Promise<PartnerCase[]> {
  try {
    const [row] = await db
      .select({ partnerCases: siteSettings.partnerCases })
      .from(siteSettings)
      .orderBy(desc(siteSettings.updatedAt), desc(siteSettings.id))
      .limit(1)
    return applyPartnerEdits(defaultPartnerCases, row?.partnerCases)
  } catch (error) {
    if (!isUndefinedColumn(error)) throw error
    // The migration has not run yet: show the original content.
    return defaultPartnerCases
  }
}

function isUndefinedColumn(error: unknown): boolean {
  const { code, cause } = (error ?? {}) as { code?: string; cause?: { code?: string } }
  return code === '42703' || cause?.code === '42703'
}
