'use server'

import { desc, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { getAdminFromCookies } from '@/lib/auth-admin'
import { validatePartnerEdit, type PartnerEdit } from '@/lib/content/partner-edits'
import { defaultPartnerCases } from '@/lib/content/supply-chain'
import { db } from '@/lib/db'
import { siteSettings } from '@/lib/db/schema'

export async function savePartnerCase(
  key: string,
  input: PartnerEdit,
): Promise<{ success: true; value: PartnerEdit } | { error: string }> {
  if (!(await getAdminFromCookies())) return { error: '登入已過期，請重新登入' }
  if (!defaultPartnerCases.some((item) => item.key === key)) return { error: '找不到這個品牌' }
  const result = validatePartnerEdit(input)
  if ('error' in result) return result

  try {
    const edit = { [key]: result.value }
    const [existing] = await db
      .select({ id: siteSettings.id })
      .from(siteSettings)
      .orderBy(desc(siteSettings.updatedAt), desc(siteSettings.id))
      .limit(1)
    if (existing) {
      // Merge in SQL so saving one brand never overwrites another.
      await db
        .update(siteSettings)
        .set({ partnerCases: sql`coalesce(${siteSettings.partnerCases}, '{}'::jsonb) || ${JSON.stringify(edit)}::text::jsonb` })
        .where(eq(siteSettings.id, existing.id))
    } else {
      await db.insert(siteSettings).values({ partnerCases: edit })
    }
    revalidatePath('/supply-chain')
    revalidatePath('/admin/partners')
    return { success: true, value: result.value }
  } catch (error) {
    console.error('savePartnerCase error:', error)
    return { error: '儲存時發生錯誤，請再試一次' }
  }
}
