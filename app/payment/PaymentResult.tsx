"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { CheckCircle, XCircle, MessageCircle, ArrowLeft } from "lucide-react"

const WHATSAPP_NUMBER = "6281388883983"

export type PendingOrder = {
  orderId: string
  amount: number
  lines: { name: string; qty: number; unitPrice: number; isFlashSale: boolean }[]
  itemIds: string[]
}

export const pendingOrderKey = (orderId: string) => `pendingOrder:${orderId}`

const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(value)

export function PaymentResult({ outcome }: { outcome: "success" | "cancel" }) {
  const params = useSearchParams()
  const orderId = params.get("order") ?? ""
  const [order, setOrder] = useState<PendingOrder | null>(null)

  useEffect(() => {
    if (!orderId) return
    const raw = localStorage.getItem(pendingOrderKey(orderId))
    if (!raw) return
    const parsed: PendingOrder = JSON.parse(raw)
    setOrder(parsed)

    // Paid items leave the cart.
    if (outcome === "success") {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]") as { id: string }[]
      localStorage.setItem("cart", JSON.stringify(cart.filter((c) => !parsed.itemIds.includes(c.id))))
    }
  }, [orderId, outcome])

  const itemsText = order
    ? order.lines.map((l) => `${l.qty}x ${l.isFlashSale ? "[FLASH SALE] " : ""}${l.name} (${formatRupiah(l.unitPrice * l.qty)})`).join("\n")
    : ""

  const message =
    outcome === "success"
      ? `Halo GetRest Store! Saya sudah bayar via QRIS.\n\nOrder ID: ${orderId}\n${itemsText ? `\n${itemsText}\n` : ""}${order ? `\nTotal: ${formatRupiah(order.amount)}\n` : ""}\nTrade link Steam saya: `
      : `Halo GetRest Store! Saya batal bayar QRIS untuk Order ID ${orderId}. Bisa dibantu?`

  const success = outcome === "success"

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#0B1120]">
      <div className="w-full max-w-md bg-white dark:bg-[#151e32] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col items-center text-center gap-3">
          {success ? (
            <CheckCircle className="text-green-500" size={56} />
          ) : (
            <XCircle className="text-red-500" size={56} />
          )}
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            {success ? "Terima kasih!" : "Pembayaran dibatalkan"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {success
              ? "Kirim konfirmasi ke WhatsApp beserta trade link Steam kamu, nanti item langsung kami kirim setelah pembayaran kami cek."
              : "Tidak ada dana yang ditarik. Item masih ada di keranjang kalau mau checkout lagi."}
          </p>
          {orderId && (
            <p className="text-xs font-mono px-3 py-1 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200">
              Order ID: {orderId}
            </p>
          )}
        </div>

        {order && (
          <ul className="mt-5 space-y-2 text-sm">
            {order.lines.map((l) => (
              <li key={l.name} className="flex justify-between gap-3 text-slate-700 dark:text-slate-300">
                <span>
                  {l.qty}x {l.name}
                </span>
                <span className="font-bold whitespace-nowrap">{formatRupiah(l.unitPrice * l.qty)}</span>
              </li>
            ))}
            <li className="flex justify-between pt-2 border-t border-slate-200 dark:border-white/10 font-black text-slate-900 dark:text-white">
              <span>Total</span>
              <span>{formatRupiah(order.amount)}</span>
            </li>
          </ul>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl flex items-center justify-center gap-2"
          >
            <MessageCircle size={18} />
            {success ? "Konfirmasi via WhatsApp" : "Hubungi via WhatsApp"}
          </a>
          <Link
            href="/"
            className="w-full py-3 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-white/5"
          >
            <ArrowLeft size={18} />
            Kembali ke toko
          </Link>
        </div>
      </div>
    </main>
  )
}
