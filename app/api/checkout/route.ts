import { NextResponse } from "next/server"
import crypto from "crypto"
import prices from "@/public/prices.json"
import { buildCatalog, pickFlashSaleItems, storeDate, unitPrice, type PriceEntry } from "@/lib/catalog"
import { createQrisPayment } from "@/lib/sumopod"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type CheckoutRequest = { items?: { id?: unknown; qty?: unknown }[] }

// The browser only says which items and how many. Prices, flash sale and stock are
// worked out here from prices.json, so the amount charged cannot be changed by the buyer.
export async function POST(req: Request) {
  let body: CheckoutRequest
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Data pesanan tidak valid." }, { status: 400 })
  }

  const requested = Array.isArray(body.items) ? body.items : []
  if (requested.length === 0 || requested.length > 50) {
    return NextResponse.json({ error: "Pilih minimal 1 item untuk checkout." }, { status: 400 })
  }

  const catalog = buildCatalog(prices as PriceEntry[])
  const flashSale = pickFlashSaleItems(catalog, storeDate())

  const lines: { name: string; qty: number; unitPrice: number; isFlashSale: boolean }[] = []
  for (const entry of requested) {
    const id = typeof entry.id === "string" ? entry.id : ""
    const qty = Number(entry.qty)
    const item = catalog.find((c) => c.id === id)

    if (!item) {
      return NextResponse.json({ error: `Item "${id}" sudah tidak dijual.` }, { status: 409 })
    }
    if (!Number.isInteger(qty) || qty < 1) {
      return NextResponse.json({ error: `Jumlah untuk ${item.name} tidak valid.` }, { status: 400 })
    }
    if (qty > item.qty) {
      return NextResponse.json({ error: `Stok ${item.name} tinggal ${item.qty}.` }, { status: 409 })
    }

    lines.push({
      name: item.name,
      qty,
      unitPrice: unitPrice(item, flashSale),
      isFlashSale: flashSale.some((f) => f.id === item.id),
    })
  }

  const amount = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0)
  if (amount < 1000) {
    return NextResponse.json({ error: "Total pembayaran minimal Rp 1.000." }, { status: 400 })
  }

  const date = storeDate().replace(/-/g, "")
  const orderId = `GRS-${date}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`

  const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "")
  const query = `order=${encodeURIComponent(orderId)}`

  try {
    const payment = await createQrisPayment({
      orderId,
      amount,
      successReturnUrl: `${origin}/payment/success?${query}`,
      cancelReturnUrl: `${origin}/payment/cancel?${query}`,
    })

    console.log("[checkout] created", { orderId, paymentId: payment.payment_id, amount, lines })

    return NextResponse.json({
      orderId,
      paymentId: payment.payment_id,
      amount,
      lines,
      paymentUrl: payment.payment_link_url,
      expiresAt: payment.expires_at,
    })
  } catch (error) {
    console.error("[checkout] SumoPod error", error)
    return NextResponse.json(
      { error: "Gagal membuat pembayaran QRIS. Coba lagi sebentar, atau hubungi kami via WhatsApp." },
      { status: 502 },
    )
  }
}
