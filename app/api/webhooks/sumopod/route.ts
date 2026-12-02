import { NextResponse } from "next/server"
import { verifyWebhook, type SumopodWebhookEvent } from "@/lib/sumopod"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// SumoPod calls this on payment.completed / failed / expired / test.
// Set the URL in SumoPod → Managed Payment → Settings → Webhook:
//   https://<your-domain>/api/webhooks/sumopod
export async function POST(req: Request) {
  const rawBody = await req.text()

  if (!verifyWebhook(req.headers, rawBody)) {
    console.warn("[sumopod-webhook] rejected: invalid signature or token")
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
  }

  let event: SumopodWebhookEvent
  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const { event_type, data } = event
  console.log("[sumopod-webhook]", event_type, {
    orderId: data?.order_id,
    paymentId: data?.payment_id,
    amount: data?.amount,
    status: data?.status,
    paidAt: data?.paid_at,
  })

  // Respond within 10 seconds, or SumoPod marks the delivery as failed.
  return NextResponse.json({ received: true })
}
