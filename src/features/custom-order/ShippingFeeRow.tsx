import Link from "next/link";
import { formatVND } from "@/lib/utils";

/** GHN's fee for the bouquet as the design page knows it; the server quotes again when the request is sent. */
export type ShippingEstimate =
  | { state: "no-address" }
  | { state: "loading" }
  | { state: "no-area" }
  | { state: "error"; message: string }
  | { state: "ready"; fee: number };

/** The fee the server will add: GHN's quote, or 0 when the address has no GHN area. */
export function shippingFeeOf(estimate: ShippingEstimate): number {
  return estimate.state === "ready" ? estimate.fee : 0;
}

/** "Phí giao hàng" in the bouquet estimate and the confirm dialog, worded as on the checkout confirm step. */
export default function ShippingFeeRow({ estimate }: { estimate: ShippingEstimate }) {
  const value = estimate.state === "ready" ? formatVND(estimate.fee)
    : estimate.state === "loading" ? "Đang tính…"
      : "—";
  const note = estimate.state === "no-area"
    ? <>Địa chỉ chưa có phường/xã. <Link href="/account/info" className="text-primary underline">Sửa địa chỉ</Link> để xem phí và đặt hàng.</>
    : estimate.state === "error" ? estimate.message
      : estimate.state === "ready" ? "Theo Giao Hàng Nhanh (GHN), đã cộng vào tạm tính."
        : null;
  // A second <dd> carries the note: a <dl> group may hold only <dt> and <dd>.
  return <div className="mt-1 flex flex-wrap justify-between">
    <dt>Phí giao hàng</dt>
    <dd className="m-0">{value}</dd>
    {note && <dd className="m-0 mt-0.5 basis-full text-body-sm text-text-muted">{note}</dd>}
  </div>;
}
