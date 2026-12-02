// Shared by the storefront (browser) and the checkout API (server), so both agree on
// which items are for sale, at what price, and which ones are in today's flash sale.

export type PriceEntry = {
  name: string
  price: number
  qty?: number
  hero?: string | null
}

export type CatalogItem = {
  id: string
  name: string
  hero: string | null
  icon: string | null
  qty: number
  price: number
  originalPrice?: number
  isFlashSale?: boolean
}

export const FLASH_SALE_DISCOUNT = 0.11
export const FLASH_SALE_COUNT = 4
export const STORE_TIME_ZONE = "Asia/Jakarta"

/** Items on sale (price and stock above zero), most expensive first. */
export function buildCatalog(entries: PriceEntry[]): CatalogItem[] {
  return entries
    .map((item) => ({
      id: item.name,
      name: item.name,
      hero: item.hero ?? null,
      icon: null,
      qty: item.qty ?? 0,
      price: item.price,
    }))
    .sort((a, b) => b.price - a.price)
    .filter((item) => item.price > 0 && item.qty > 0)
}

/** Today's date (YYYY-MM-DD) in the store's time zone, the same for every visitor and the server. */
export function storeDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

/** Four items picked by a seed from the date, each 11% off. */
export function pickFlashSaleItems(catalog: CatalogItem[], date: string): CatalogItem[] {
  if (catalog.length === 0 || !date) return []

  let seed = parseInt(date.replace(/-/g, ""))
  const random = () => {
    const a = 1664525
    const c = 1013904223
    const m = 4294967296
    seed = (a * seed + c) % m
    return seed / m
  }

  const shuffled = [...catalog]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled.slice(0, FLASH_SALE_COUNT).map((item) => ({
    ...item,
    originalPrice: item.price,
    price: Math.floor(item.price * (1 - FLASH_SALE_DISCOUNT)),
    isFlashSale: true,
  }))
}

/** The price a buyer pays today for one unit of an item. */
export function unitPrice(item: CatalogItem, flashSaleItems: CatalogItem[]): number {
  const flash = flashSaleItems.find((f) => f.id === item.id)
  return flash ? flash.price : item.price
}
