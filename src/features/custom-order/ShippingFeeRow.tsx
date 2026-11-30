import Link from "next/link";
import { formatVND } from "@/lib/utils";

/** GHN's fee for the bouquet as the design page knows it; the server quotes again when the request is sent. */
export type ShippingEstimate =
  | { state: "no-address" }
  | { state: "loading" }
  | { state: "no-area" }
  | { state: "error"; message: string }
  | { state: "ready"; fee: number };

/** GHN's quote once ready; 0 otherwise (the request cannot be sent until the quote is ready). */
export function shippingFeeOf(estimate: ShippingEstimate): number {
  return estimate.state === "ready" ? estimate.fee : 0;
}

/** "Phí giao hàng" in the bouquet estimate and the confirm dialog, worded as on the checkout confirm step. */
export default function ShippingFeeRow({ estimate, onRetry }: { estimate: ShippingEstimate; onRetry?: () => void }) {
  const value = estimate.state === "ready" ? formatVND(estimate.fee)
    : estimate.state === "loading" ? "Đang tính…"
      : "—";
  // Without a fee there is no total to confirm, so a failed quote offers a retry (plan 29 Nov, section 0).
  const note = estimate.state === "no-area"
    ? <>Địa chỉ chưa có phường/xã. <Link href="/account/info" className="text-primary underline">Sửa địa chỉ</Link> để xem phí và đặt hàng.</>
    : estimate.state === "error"
      ? <>{estimate.message} Chưa có phí giao hàng nên chưa thể gửi yêu cầu.{onRetry && <> <button type="button" onClick={onRetry} className="font-bold text-primary underline">Thử lại</button></>}</>
      : estimate.state === "ready" ? "Theo Giao Hàng Nhanh (GHN), đã cộng vào tạm tính."
        : null;
  // A second <dd> carries the note: a <dl> group may hold only <dt> and <dd>.
  return <div className="mt-1 flex flex-wrap justify-between">
    <dt>Phí giao hàng</dt>
    <dd className="m-0">{value}</dd>
    {note && <dd className="m-0 mt-0.5 basis-full text-body-sm text-text-muted">{note}</dd>}
  </div>;
}
