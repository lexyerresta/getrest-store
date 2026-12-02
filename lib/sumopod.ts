import crypto from "crypto"

// SumoPod Managed Payment. Docs: SumoPod dashboard → Managed Payment → Quick Start.
// Sandbox: https://api-pay-sandbox.sumopod.com  ·  Live: set SUMOPOD_API_BASE_URL to the live URL.

export type SumopodPayment = {
  payment_id: string
  order_id: string
  amount: number
  fee: number
  net_amount: number
  payment_link_url: string
  status: string
  expires_at: string
}

export type SumopodWebhookEvent = {
  event_type: "payment.completed" | "payment.failed" | "payment.expired" | "payment.test" | string
  data: {
    payment_id: string
    order_id: string
    amount: number
    fee: number
    net_amount: number
    status: string
    payment_method: string
    paid_at?: string
    settled_at?: string
    completed_at?: string
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

export async function createQrisPayment(input: {
  orderId: string
  amount: number
  successReturnUrl: string
  cancelReturnUrl: string
}): Promise<SumopodPayment> {
  const baseUrl = (process.env.SUMOPOD_API_BASE_URL || "https://api-pay-sandbox.sumopod.com").replace(/\/$/, "")
  const apiKey = requireEnv("SUMOPOD_API_KEY")

  const res = await fetch(`${baseUrl}/api/v1/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Api-Key": apiKey },
    body: JSON.stringify({
      order_id: input.orderId,
      amount: input.amount,
      currency: "IDR",
      expires_in_hours: 1,
      success_return_url: input.successReturnUrl,
      cancel_return_url: input.cancelReturnUrl,
      payment_method_type_code: process.env.SUMOPOD_PAYMENT_METHOD || "QRIS",
    }),
    cache: "no-store",
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`SumoPod responded ${res.status}: ${body.slice(0, 300)}`)
  }

  return (await res.json()) as SumopodPayment
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb)
}

/**
 * Checks that a webhook came from SumoPod. Uses the Svix signature when
 * SUMOPOD_WEBHOOK_SECRET (whsec_...) is set, otherwise the X-Webhook-Token header
 * against SUMOPOD_WEBHOOK_TOKEN (whtok_...). Rejects when neither is configured.
 */
export function verifyWebhook(headers: Headers, rawBody: string): boolean {
  const secret = process.env.SUMOPOD_WEBHOOK_SECRET
  if (secret) {
    const id = headers.get("svix-id")
    const timestamp = headers.get("svix-timestamp")
    const signature = headers.get("svix-signature")
    if (!id || !timestamp || !signature) return false

    // Reject replays older than 5 minutes.
    const age = Math.abs(Date.now() / 1000 - Number(timestamp))
    if (!Number.isFinite(age) || age > 300) return false

    const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64")
    const expected = crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest("base64")
    return signature
      .split(" ")
      .map((part) => part.split(",")[1] ?? "")
      .some((candidate) => safeEqual(candidate, expected))
  }

  const token = process.env.SUMOPOD_WEBHOOK_TOKEN
  if (token) {
    const received = headers.get("x-webhook-token") ?? ""
    return safeEqual(received, token)
  }

  return false
}
