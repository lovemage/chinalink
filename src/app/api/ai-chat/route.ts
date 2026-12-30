import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import {
  appendMemberAiMessage,
  getAiContextSnapshot,
  getAiPublicConfig,
  getAiServerConfig,
  getMemberAiMessages,
  pruneMemberAiMessages,
} from '@/lib/queries/ai-chat'
import { askOpenRouter, sitePages } from '@/lib/services/openrouter'
import { getPartnerCases } from '@/lib/queries/partner-cases'
import { buildAllowedLinks, sanitizeAssistantLinks } from '@/lib/ai-chat/sanitize'
import { buildGuestResponseMessages, normalizeGuestHistory } from '@/lib/ai-chat/guest-history'

function getSessionCustomerId(session: unknown): number | null {
  const id = (session as { customerId?: number } | null)?.customerId
  if (!id || Number.isNaN(Number(id))) return null
  return Number(id)
}

export async function GET() {
  const session = await auth()
  const customerId = getSessionCustomerId(session)

  const config = await getAiPublicConfig()
  if (!config.enabled) {
    return NextResponse.json({ error: 'AI 客服暫時未啟用' }, { status: 503 })
  }

  if (!session?.user || !customerId) {
    return NextResponse.json({
      messages: [],
      config,
    })
  }

  const messages = await getMemberAiMessages(customerId, 20)
  return NextResponse.json({
    messages,
    config,
  })
}

export async function POST(req: Request) {
  const session = await auth()
  const customerId = getSessionCustomerId(session)

  const body = (await req.json()) as { message?: string; history?: unknown }
  const message = String(body.message ?? '').trim()
  if (!message) {
    return NextResponse.json({ error: '訊息不可為空白' }, { status: 400 })
  }

  const config = await getAiServerConfig()
  if (!config.enabled || !config.apiKey || !config.model) {
    return NextResponse.json({ error: 'AI 客服尚未完成設定' }, { status: 503 })
  }

  try {
    const isMember = !!session?.user && !!customerId
    const guestHistory = normalizeGuestHistory(body.history, 20)
    const [history, context, partnerCases] = await Promise.all([
      isMember ? getMemberAiMessages(customerId, 20) : Promise.resolve(guestHistory),
      getAiContextSnapshot(),
      getPartnerCases(),
    ])

    const reply = await askOpenRouter({
      apiKey: config.apiKey,
      model: config.model,
      adminNotes: [config.systemPrompt, config.prompt].filter((text) => text.trim()).join('\n\n'),
      userMessage: message,
      history,
      lineOfficialUrl: config.lineOfficialUrl,
      lineOfficialId: config.lineOfficialId,
      whatsappUrl: config.whatsappUrl,
      context,
      partnerCases,
    })
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.chinalink.tw'
    const allowedLinks = buildAllowedLinks(
      context,
      {
        lineOfficialUrl: config.lineOfficialUrl,
        whatsappUrl: config.whatsappUrl,
        extraUrls: [...sitePages(siteUrl).map((page) => page.url), ...partnerCases.map((item) => item.url)],
      },
      siteUrl,
    )
    const safeReply = sanitizeAssistantLinks(reply, allowedLinks, siteUrl)

    if (!isMember) {
      return NextResponse.json({
        message: safeReply,
        messages: buildGuestResponseMessages(history, message, safeReply),
      })
    }

    await appendMemberAiMessage(customerId, 'user', message)
    await appendMemberAiMessage(customerId, 'assistant', safeReply)
    await pruneMemberAiMessages(customerId, 20)

    const messages = await getMemberAiMessages(customerId, 20)

    return NextResponse.json({
      message: safeReply,
      messages,
    })
  } catch (error) {
    console.error('[ai-chat] failed:', error)
    return NextResponse.json(
      { error: 'AI 客服忙碌中，請稍後再試或改聯繫官方 LINE/WhatsApp' },
      { status: 502 },
    )
  }
}
