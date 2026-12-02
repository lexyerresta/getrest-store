import { Suspense } from "react"
import { PaymentResult } from "../PaymentResult"

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PaymentResult outcome="success" />
    </Suspense>
  )
}
