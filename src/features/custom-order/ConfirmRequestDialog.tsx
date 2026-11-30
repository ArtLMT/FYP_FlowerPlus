import Button from "@/components/ui/Button";
import ModalDialog from "@/components/ui/ModalDialog";
import BuyerPhoneNotice from "@/features/checkout/components/BuyerPhoneNotice";
import { UNITS, type Material } from "@/features/custom-order/QuantityStepper";
import ShippingFeeRow, { type ShippingEstimate } from "@/features/custom-order/ShippingFeeRow";
import type { CustomPriceChange } from "@/lib/services/custom-orders";
import { deliverySlotLabel, type DeliveryTimeSlot } from "@/lib/services/orders";
import { formatCalendarDate, formatVND } from "@/lib/utils";

const CANCEL_BUTTON = "min-h-11 rounded-lg border border-neutral-border bg-white px-4 text-sm font-semibold text-text-secondary";
const MAIN_BUTTON = "min-h-11 rounded-lg bg-primary px-5 text-sm font-bold text-white hover:bg-primary-hover";

/**
 * The last look before a custom request goes to the shop (screen inventory K5). The total shown here is
 * what is sent as `expectedTotal`. When the server answered with a new price, that price is shown and
 * must be confirmed again (plan 29 Nov, section 0). A new request is paid online only (section 1).
 */
export default function ConfirmRequestDialog({ typeName, lines, subtotal, fee, shippingEstimate, estimate, priceChange, address, date, slot, submitting, onClose, onSend }: {
  typeName: string;
  lines: { material: Material; quantity: number }[];
  subtotal: number;
  fee: number;
  shippingEstimate: ShippingEstimate;
  estimate: number;
  /** The server's current price after a CHECKOUT_PRICE_CHANGED answer; null before. */
  priceChange: CustomPriceChange | null;
  address: string;
  date: string;
  slot: DeliveryTimeSlot | "";
  submitting: boolean;
  onClose: () => void;
  onSend: () => void;
}) {
  return <ModalDialog
    title="Gửi yêu cầu thiết kế?"
    onClose={() => { if (!submitting) onClose(); }}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" disabled={submitting} onClick={onClose} className={CANCEL_BUTTON}>Xem lại</Button>
      <Button type="button" disabled={submitting} onClick={onSend} className={MAIN_BUTTON}>
        {submitting ? "Đang gửi…" : priceChange ? `Đồng ý ${formatVND(priceChange.payableTotal)} và gửi` : "Xác nhận gửi"}
      </Button>
    </div>}
  >
    <BuyerPhoneNotice className="mb-3" />
    {priceChange && <section role="alert" aria-label="Giá mới" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 font-sans text-body-sm text-amber-950">
      <p className="m-0 font-bold">Giá vừa thay đổi. Vui lòng xem tổng mới và xác nhận lại.</p>
      <dl className="m-0 mt-2 grid grid-cols-2 gap-y-1">
        <dt>Nguyên liệu và phí công</dt><dd className="m-0 text-right">{formatVND(priceChange.currentSubtotal)}</dd>
        <dt>Phí giao hàng (GHN)</dt><dd className="m-0 text-right">{formatVND(priceChange.shippingFee)}</dd>
        <dt className="font-bold">Tổng mới</dt><dd className="m-0 text-right font-bold">{formatVND(priceChange.payableTotal)}</dd>
      </dl>
    </section>}
    <p className="m-0 font-sans text-[16px] font-bold text-text-primary">{typeName}</p>
    <ul className="m-0 mt-2 list-none p-0 font-sans text-body-sm text-text-secondary">
      {lines.map(({ material, quantity }) => <li key={material.id} className="flex justify-between gap-3 py-1">
        <span className="min-w-0 break-words">{material.name} × {quantity} {UNITS[material.unitOfMeasure]}</span>
        <span className="flex-shrink-0">{formatVND(Math.round(material.sellingPrice * quantity))}</span>
      </li>)}
    </ul>
    {!priceChange && <dl className="m-0 mt-3 border-t border-neutral-border pt-3 font-sans text-body-sm text-text-secondary">
      <div className="flex justify-between"><dt>Nguyên liệu</dt><dd className="m-0">{formatVND(subtotal)}</dd></div>
      <div className="mt-1 flex justify-between"><dt>Phí công</dt><dd className="m-0">{formatVND(fee)}</dd></div>
      <ShippingFeeRow estimate={shippingEstimate} />
      <div className="mt-2 flex items-baseline justify-between text-text-primary">
        <dt className="font-bold">Tổng</dt>
        <dd className="m-0 font-serif text-[22px] font-semibold text-primary-deep">{formatVND(estimate)}</dd>
      </div>
    </dl>}
    <div className="mt-3 space-y-1 border-t border-neutral-border pt-3 font-sans text-body-sm text-text-secondary">
      <p className="m-0"><strong className="text-text-primary">Giao đến:</strong> {address}</p>
      <p className="m-0"><strong className="text-text-primary">Thời gian mong muốn:</strong> {date ? `${formatCalendarDate(date)}${slot ? ` · ${deliverySlotLabel(slot)}` : ""}` : "Không chọn"}</p>
      <p className="m-0"><strong className="text-text-primary">Thanh toán:</strong> trực tuyến (mô phỏng, không trừ tiền thật), sau khi cửa hàng duyệt.</p>
    </div>
    <p className="m-0 mt-3 rounded-lg bg-neutral-surface p-3 font-sans text-body-sm text-text-primary">
      Cửa hàng sẽ xem yêu cầu và có thể đề xuất thay đổi. Sau khi cửa hàng duyệt, bạn có 3 ngày để thanh toán trực tuyến; quá hạn đơn sẽ tự động hủy. Bạn có thể hủy đơn khi đang chờ thanh toán.
    </p>
  </ModalDialog>;
}
