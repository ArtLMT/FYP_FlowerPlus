"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Button from "@/components/ui/Button";
import ModalDialog from "@/components/ui/ModalDialog";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/features/account/order-status";
import CustomOrderPanel from "@/features/admin/CustomOrderPanel";
import FeedbackToast from "@/features/admin/FeedbackToast";
import OrderStatusBadge from "@/features/admin/OrderStatusBadge";
import GhnJourney from "@/features/admin/GhnJourney";
import { formatAmount, shortOrderId } from "@/features/admin/StockAlert";
import { useStaffNames } from "@/features/admin/hooks/use-staff-names";
import { useResource } from "@/lib/hooks/use-resource";
import { ADVANCE_LABELS, FAILED_DELIVERY_REASONS, ORDER_STATUS_LABELS } from "@/features/admin/order-labels";
import { productTypeLabel } from "@/features/admin/product-labels";
import type { OrderStock } from "@/lib/services/inventory";
import type { ProposalInput } from "@/lib/services/custom-orders";
import { getBuyerContact, type CourierInput, type FailedDeliveryReason, type ManagementOrder } from "@/lib/services/orders";
import { formatShopDateTime } from "@/lib/utils";
import { SkeletonRows } from "@/components/ui/Skeleton";

export const formatMoney = (value: number) => `${Number(value).toLocaleString("vi-VN")} ₫`;

type HistoryEntry = ManagementOrder["history"][number];

/**
 * One Order as a full page inside the Orders workspace (screen decision Q3): the list is replaced
 * while it is open, and "Quay lại" returns to it with its filter and page kept. Modals are only for
 * confirmations (the cancel reason).
 *
 * UI map:
 * - Back link, title and the two actions: top of `OrderDetail`.
 * - Who cancelled and why: `CancellationBlock`.
 * - Products and status history: the wide left column; delivery, payment and stock: the right column.
 * - The cancel reason prompt: `CancelOrderDialog`.
 */
export default function OrderDetail({
  order,
  loading,
  error,
  saving,
  feedback,
  stock,
  viewerId,
  onBack,
  onReload,
  onAdvance,
  onCancel,
  onFailDelivery,
  onRefund,
  onPropose,
  onApprove,
  isAdmin = false,
}: {
  /** Undefined until this Order has loaded; a reload keeps the previous copy on screen. */
  order: ManagementOrder | undefined;
  loading: boolean;
  error: string;
  saving: boolean;
  feedback: { kind: "success" | "error"; text: string } | null;
  /** Stock coverage when the Order is waiting for preparation; undefined otherwise. */
  stock: OrderStock | undefined;
  /** The signed-in account, so its own actions read "Bạn". */
  viewerId: string | undefined;
  onBack: () => void;
  onReload: () => void;
  onAdvance: (courier?: CourierInput) => Promise<boolean>;
  onCancel: (note: string, requestedByCustomer: boolean) => Promise<boolean>;
  onFailDelivery: (reason: FailedDeliveryReason, note: string) => Promise<boolean>;
  onRefund: (note: string) => Promise<boolean>;
  /** Only an Admin records refunds (Finance H10); the server refuses Staff as well. */
  isAdmin?: boolean;
  onPropose: (basedOnTermsNo: number, input: ProposalInput) => Promise<boolean>;
  onApprove: (termsNo: number) => Promise<boolean>;
}) {
  const [cancelling, setCancelling] = useState(false);
  const [askingCourier, setAskingCourier] = useState(false);
  const [failing, setFailing] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const nameOf = useStaffNames(order?.history.map((entry) => entry.changedBy) ?? []);
  // The buyer, to confirm with: the recipient of a gift should not be the one called.
  const buyer = useResource(() => getBuyerContact(order!.id), order ? `buyer-${order.id}` : null);

  // Opened from far down the list: bring the page's top into view.
  useEffect(() => {
    const page = pageRef.current;
    if (page && page.getBoundingClientRect().top < 0) page.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  const back = <Button type="button" onClick={onBack} className="text-sm font-semibold text-text-secondary hover:text-primary-deep">← Quay lại danh sách đơn hàng</Button>;

  if (!order) return <div ref={pageRef} className="space-y-4">
    {back}
    <section className="rounded-xl border border-neutral-border bg-white px-5 py-10 text-center shadow-sm">
      {loading ? <SkeletonRows label="Đang tải chi tiết…" /> : <>
        <p role="alert" className="text-sm text-red-800">{error || "Không tìm thấy đơn hàng này."}</p>
        <Button type="button" onClick={onReload} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Thử lại</Button>
      </>}
    </section>
  </div>;

  // The prompt closes by itself once the Order can no longer be cancelled (changed meanwhile).
  const showCancelDialog = cancelling && order.canCancel;
  const showFailDialog = failing && order.canFailDelivery;
  const refundDue = order.online?.refundDue === true;
  // Closes by itself once the refund is recorded (the order no longer owes it).
  const showRefundDialog = refunding && isAdmin && refundDue;
  const failure = order.status === "FAILED_DELIVERY"
    ? order.history.findLast((entry) => entry.newStatus === "FAILED_DELIVERY")
    : undefined;
  const cancellation = order.status === "CANCELLED"
    ? order.history.findLast((entry) => entry.newStatus === "CANCELLED")
    : undefined;

  return <div ref={pageRef} className="space-y-5">
    {/* Back link, title, and the only lifecycle and cancellation actions. */}
    <div className="flex flex-col gap-4 border-b border-neutral-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-3xl font-semibold text-text-primary">Đơn {shortOrderId(order.id)}</h2>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-1.5 text-sm text-text-muted">
          Tạo lúc {formatShopDateTime(order.createdAt)}
          {order.nextStatus && <> · Bước tiếp theo: <strong className="text-text-secondary">{ORDER_STATUS_LABELS[order.nextStatus]}</strong></>}
        </p>
        <p className="mt-1 break-all font-mono text-xs text-text-muted">{order.id}</p>
      </div>
      {(order.canCancel || order.canFailDelivery || order.nextStatus) && <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {order.canFailDelivery && <Button type="button" disabled={saving} onClick={() => setFailing(true)} className="min-h-11 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Giao không thành công</Button>}
        {order.canCancel && <Button type="button" disabled={saving} onClick={() => setCancelling(true)} className="min-h-11 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Hủy đơn</Button>}
        {order.nextStatus && <Button type="button" disabled={saving} onClick={() => { if (order.needsCourier) setAskingCourier(true); else void onAdvance(); }} className="min-h-11 rounded-lg bg-primary px-5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">{saving && !showCancelDialog && !showFailDialog && !askingCourier ? "Đang cập nhật…" : ADVANCE_LABELS[order.status] ?? "Chuyển bước tiếp theo"}</Button>}
      </div>}
    </div>

    {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    <FeedbackToast feedback={showCancelDialog || showFailDialog ? null : feedback} />

    {cancellation && <CancellationBlock entry={cancellation} order={order} viewerId={viewerId} nameOf={nameOf} />}
    {failure && <FailedDeliveryBlock entry={failure} order={order} viewerId={viewerId} nameOf={nameOf} />}

    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-5">
        {order.type === "CUSTOM" && <CustomOrderPanel order={order} saving={saving} onPropose={onPropose} onApprove={onApprove} />}

        {/* Product lines and the Order total are intentionally one visual table. */}
        {order.lines.length > 0 && <Card title="Sản phẩm">
          <div className="-mx-4 -mb-4 sm:-mx-5 sm:-mb-5">
            {order.lines.map((line, index) => <div key={line.productId ?? index} className="flex items-start justify-between gap-4 border-t border-neutral-border px-4 py-3 sm:px-5"><div className="min-w-0"><p className="font-semibold text-text-primary">{line.productName}</p><p className="mt-1 text-xs text-text-muted">{line.productType && `${productTypeLabel(line.productType)} · `}{line.quantity} sản phẩm × {formatMoney(line.unitPrice)}</p></div><p className="whitespace-nowrap font-semibold tabular-nums text-text-primary">{formatMoney(line.lineTotal)}</p></div>)}
            {order.shippingFee > 0 && <div className="flex items-center justify-between border-t border-neutral-border px-4 py-3 sm:px-5"><span className="text-sm text-text-secondary">Phí giao hàng (GHN)</span><span className="tabular-nums text-text-primary">{formatMoney(order.shippingFee)}</span></div>}
            <div className="flex items-center justify-between border-t border-neutral-border bg-neutral-canvas/60 px-4 py-3 sm:px-5"><span className="text-sm font-semibold text-text-secondary">Tổng cộng</span><strong className="text-lg tabular-nums text-primary-deep">{formatMoney(order.total)}</strong></div>
          </div>
        </Card>}

        <Card title="Lịch sử trạng thái">
          <ol className="space-y-4 border-l-2 border-neutral-border pl-4">
            {/* Newest first, like the GHN journey nested inside Đang giao and the customer's history. */}
            {[...order.history].reverse().map((entry, index) => <li key={`${entry.createdAt}-${index}`} className="relative">
              <span className={`absolute -left-[21px] top-1 size-2.5 rounded-full ${entry.newStatus === "CANCELLED" || entry.newStatus === "FAILED_DELIVERY" ? "bg-red-700" : "bg-primary"}`} />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-text-primary">{ORDER_STATUS_LABELS[entry.newStatus]}</span>
                <span className="text-xs text-text-muted">{formatShopDateTime(entry.createdAt)} · {actorOf(entry, order, viewerId, nameOf).short}</span>
              </div>
              {entry.note && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text-secondary">{entry.note}</p>}
              {/* GHN's journey is the detail of the handover step, so it lives inside it. */}
              {entry.newStatus === "DELIVERING" && order.ghn.orderCode && <GhnJourney orderId={order.id} />}
            </li>)}
          </ol>
        </Card>
      </div>

      <div className="min-w-0 space-y-5">
        <Card title="Giao hàng">
          <dl className="space-y-3">
            <Field label="Người đặt (gọi xác nhận)">
              {buyer.data
                ? <>
                  {buyer.data.name}
                  {buyer.data.phone
                    ? <> · <a href={`tel:${buyer.data.phone}`} className="font-semibold text-primary-deep underline">{buyer.data.phone}</a></>
                    : <span className="text-text-muted"> · chưa có số điện thoại</span>}
                  <span className="block break-all text-xs text-text-muted">{buyer.data.email}</span>
                </>
                : buyer.error ? <span className="text-text-muted">Không tải được thông tin người đặt</span> : <span className="text-text-muted">Đang tải…</span>}
            </Field>
            <Field label="Người nhận">{order.address.recipientName}</Field>
            <Field label="Điện thoại">{order.address.recipientPhone}</Field>
            <Field label="Địa chỉ">{order.address.deliveryAddress}</Field>
            <Field label="Thời gian mong muốn">{order.deliveryWishText ?? "Không chọn"}</Field>
            {order.courierReference && <Field label="Người giao (thu hộ)">{order.courierName} · {order.courierReference}</Field>}
            {order.ghn.orderCode
              ? <>
                <Field label="Mã vận đơn GHN">{order.ghn.orderCode}</Field>
                {order.ghn.fee !== null && <Field label="Phí GHN (cửa hàng trả)">{formatMoney(order.ghn.fee)}</Field>}
                {order.ghn.expectedDeliveryAt && <Field label="GHN dự kiến giao">{formatShopDateTime(order.ghn.expectedDeliveryAt)}</Field>}
              </>
              : order.ghn.hasArea && order.status === "READY" && <Field label="Vận chuyển">Đơn GHN sẽ được tạo khi bắt đầu giao</Field>}
            {order.customerNote && <Field label="Ghi chú khách hàng"><span className="whitespace-pre-wrap">{order.customerNote}</span></Field>}
          </dl>
        </Card>


        <Card title="Thanh toán">
          <dl className="space-y-3">
            <Field label="Phương thức">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</Field>
            <Field label="Trạng thái">{PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}{order.paidAt && <span className="text-text-muted"> · {formatShopDateTime(order.paidAt)}</span>}</Field>
            {order.online?.dueAt && <Field label="Hạn thanh toán">{formatShopDateTime(order.online.dueAt)}</Field>}
            {order.voucherCode && <Field label={`Voucher ${order.voucherCode}`}>−{formatMoney(order.voucherDiscountAmount ?? 0)}</Field>}
          </dl>
          {refundDue && <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">Cần hoàn tiền {formatMoney(order.total)} (mô phỏng)</p>
            {isAdmin
              ? <Button type="button" disabled={saving} onClick={() => setRefunding(true)} className="mt-2 min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">Hoàn tiền (mô phỏng)</Button>
              : <p className="mt-1 text-xs">Chỉ Quản trị viên ghi nhận hoàn tiền.</p>}
          </div>}
        </Card>


        {stock && <StockCard stock={stock} />}
      </div>
    </div>

    {askingCourier && order.needsCourier && <CourierDialog saving={saving} error={feedback?.kind === "error" ? feedback.text : ""} onClose={() => setAskingCourier(false)} onSubmit={onAdvance} />}

    {showFailDialog && <FailDeliveryDialog saving={saving} error={feedback?.kind === "error" ? feedback.text : ""}
      paidOnline={order.paymentMethod === "ONLINE" && order.paymentStatus === "SUCCESS" && order.total > 0}
      voucherCode={order.voucherCode}
      onClose={() => setFailing(false)} onSubmit={onFailDelivery} />}

    {showRefundDialog && <RefundDialog saving={saving} error={feedback?.kind === "error" ? feedback.text : ""} amount={order.total} onClose={() => setRefunding(false)} onRefund={onRefund} />}

    {showCancelDialog &&<CancelOrderDialog saving={saving} error={feedback?.kind === "error" ? feedback.text : ""} onClose={() => setCancelling(false)} onCancel={onCancel} />}
  </div>;
}

/**
 * Who changed the status. The server gives the account id: the Order's own customer, or someone from
 * the shop (Staff or Admin), named through the staff-name lookup, who may be the person looking at the page.
 */
function actorOf(entry: HistoryEntry, order: ManagementOrder, viewerId: string | undefined, nameOf: StaffNameOf) {
  if (!entry.changedBy) return { short: "Không rõ người thực hiện", long: "Không rõ người thực hiện" };
  if (entry.changedBy === order.customerId) return { short: "Khách hàng", long: "Khách hàng" };
  if (entry.changedBy === viewerId) return { short: "Bạn", long: "Cửa hàng · bạn" };
  const name = nameOf(entry.changedBy, "");
  return { short: name || "Cửa hàng", long: name ? `Cửa hàng · ${name}` : "Cửa hàng" };
}

type StaffNameOf = ReturnType<typeof useStaffNames>;

/** U4: who cancelled, when, from which status, and the reason in full. */
function CancellationBlock({ entry, order, viewerId, nameOf }: { entry: HistoryEntry; order: ManagementOrder; viewerId: string | undefined; nameOf: StaffNameOf }) {
  return <section aria-labelledby="order-cancellation-heading" className="rounded-xl border border-red-200 bg-red-50/60 p-4 sm:p-5">
    <h3 id="order-cancellation-heading" className="font-serif text-lg font-semibold text-red-800">Đơn hàng đã bị hủy</h3>
    <dl className="mt-3 grid gap-3 sm:grid-cols-3">
      <Field label="Người hủy"><strong>{actorOf(entry, order, viewerId, nameOf).long}</strong></Field>
      <Field label="Thời điểm">{formatShopDateTime(entry.createdAt)}</Field>
      <Field label="Trạng thái khi hủy">{entry.oldStatus ? ORDER_STATUS_LABELS[entry.oldStatus] : "—"}</Field>
    </dl>
    <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-text-muted">Lý do</p>
    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text-primary">{entry.note || "Không có ghi chú."}</p>
  </section>;
}

/** Who recorded the failed delivery, when, and the reason with any note (BR-STATUS-11). */
function FailedDeliveryBlock({ entry, order, viewerId, nameOf }: { entry: HistoryEntry; order: ManagementOrder; viewerId: string | undefined; nameOf: StaffNameOf }) {
  const reason = FAILED_DELIVERY_REASONS.find((option) => option.value === order.failedDeliveryReason);
  return <section aria-labelledby="order-failure-heading" className="rounded-xl border border-red-200 bg-red-50/60 p-4 sm:p-5">
    <h3 id="order-failure-heading" className="font-serif text-lg font-semibold text-red-800">Giao hàng không thành công</h3>
    <dl className="mt-3 grid gap-3 sm:grid-cols-3">
      <Field label="Người ghi nhận"><strong>{actorOf(entry, order, viewerId, nameOf).long}</strong></Field>
      <Field label="Thời điểm">{formatShopDateTime(entry.createdAt)}</Field>
      <Field label="Lỗi thuộc về">{reason ? (reason.customerFault ? "Khách hàng" : "Cửa hàng / vận chuyển") : "—"}</Field>
    </dl>
    <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-text-muted">Lý do</p>
    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text-primary">{entry.note || reason?.label || "—"}</p>
    <p className="mt-3 text-xs text-text-muted">Đơn đã kết thúc. Hoa không được trả lại kho tự động; món còn nguyên (ví dụ bình) nhập lại bằng điều chỉnh kho.</p>
  </section>;
}

/**
 * What a reason does to the customer, so staff see it before confirming (BR-PEN-07, BR-STATUS-06,
 * BR-VOU-10; decision record 2026-11-28). The server applies the same rules.
 */
function failureConsequences(customerFault: boolean, paidOnline: boolean, voucherCode: string | null): string[] {
  if (customerFault) {
    return [
      "Khách hàng bị cộng 6 điểm phạt.",
      ...(paidOnline ? ["Không hoàn tiền đơn đã thanh toán trực tuyến."] : []),
      ...(voucherCode ? [`Không trả lại lượt dùng mã ${voucherCode}.`] : []),
    ];
  }
  return [
    "Không cộng điểm phạt cho khách.",
    ...(paidOnline ? ["Đơn được đưa vào danh sách Cần hoàn tiền; Quản trị viên ghi nhận hoàn toàn bộ (mô phỏng)."] : []),
    ...(voucherCode ? [`Trả lại lượt dùng mã ${voucherCode} cho khách.`] : []),
  ];
}

/** Delivering → Failed Delivery: one reason from the fixed list, plus an optional note. */
function FailDeliveryDialog({ saving, error, paidOnline, voucherCode, onClose, onSubmit }: {
  saving: boolean;
  error: string;
  /** Paid through the simulated gateway: the reason decides whether the money is refunded. */
  paidOnline: boolean;
  voucherCode: string | null;
  onClose: () => void;
  onSubmit: (reason: FailedDeliveryReason, note: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState<FailedDeliveryReason | "">("");
  const chosen = FAILED_DELIVERY_REASONS.find((option) => option.value === reason);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason) return;
    setSubmitted(true);
    if (await onSubmit(reason, note.trim())) onClose();
  }

  return <ModalDialog
    title="Giao hàng không thành công"
    onClose={() => { if (!saving) onClose(); }}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" disabled={saving} onClick={onClose} className="min-h-11 rounded-lg border border-neutral-border px-4 text-sm font-semibold text-text-secondary">Quay lại</Button>
      <Button type="submit" form="fail-delivery-form" disabled={saving || !reason} className="min-h-11 rounded-lg bg-red-700 px-5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Đang lưu…" : "Xác nhận giao không thành công"}</Button>
    </div>}
  >
    <form id="fail-delivery-form" onSubmit={(event) => void submit(event)} className="space-y-3">
      <p className="text-sm text-text-muted">Đơn sẽ kết thúc ở trạng thái Giao thất bại và không thể chuyển tiếp. Lý do được lưu trong lịch sử đơn và khách hàng cũng thấy được.</p>
      {submitted && error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-text-secondary">Lý do</legend>
        {FAILED_DELIVERY_REASONS.map((option) => <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-neutral-border px-3 text-sm has-[:checked]:border-red-300 has-[:checked]:bg-red-50/60">
          <input type="radio" name="reason" value={option.value} checked={reason === option.value} onChange={() => setReason(option.value)} />
          <span className="flex-1">{option.label}</span>
          <span className={`text-xs font-semibold ${option.customerFault ? "text-red-700" : "text-text-muted"}`}>{option.customerFault ? "Lỗi khách: +6 điểm" : "Lỗi cửa hàng/vận chuyển: không phạt"}</span>
        </label>)}
      </fieldset>
      {chosen && <div role="status" className={`rounded-lg px-4 py-3 text-sm ${chosen.customerFault ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900"}`}>
        <p className="font-semibold">Khi xác nhận lý do này:</p>
        <ul className="mt-1 list-disc pl-5">
          {failureConsequences(chosen.customerFault, paidOnline, voucherCode).map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>}
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">Ghi chú (không bắt buộc)
        <textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: gọi 3 lần không nghe máy" className="resize-y rounded-lg border border-neutral-border bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-primary" />
      </label>
    </form>
  </ModalDialog>;
}

/** Admin records the simulated refund; no money moves. The note is optional. */
function RefundDialog({ saving, error, amount, onClose, onRefund }: {
  saving: boolean;
  error: string;
  amount: number;
  onClose: () => void;
  onRefund: (note: string) => Promise<boolean>;
}) {
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (await onRefund(note.trim())) onClose();
  }

  return <ModalDialog
    title="Hoàn tiền (mô phỏng)"
    onClose={() => { if (!saving) onClose(); }}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" disabled={saving} onClick={onClose} className="min-h-11 rounded-lg border border-neutral-border px-4 text-sm font-semibold text-text-secondary">Quay lại</Button>
      <Button type="submit" form="refund-order-form" disabled={saving} className="min-h-11 rounded-lg bg-primary px-5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Đang lưu…" : "Xác nhận hoàn tiền"}</Button>
    </div>}
  >
    <form id="refund-order-form" onSubmit={(event) => void submit(event)} className="space-y-3">
      <p className="text-sm text-text-muted">Ghi nhận hoàn toàn bộ {formatMoney(amount)} cho khách. Đây chỉ là hoàn tiền mô phỏng, không có tiền thật chuyển đi, và không thể ghi nhận lần hai.</p>
      {submitted && error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">Ghi chú (không bắt buộc)
        <textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className="resize-y rounded-lg border border-neutral-border bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-primary" />
      </label>
    </form>
  </ModalDialog>;
}

/** The materials this waiting Order still lacks; the stock alert at the top lists them for every Order. */
function StockCard({ stock }: { stock: OrderStock }) {
  return <Card title="Nguyên liệu">
    {stock.canPrepare
      ? <p className="text-sm text-text-secondary">Đủ nguyên liệu để bắt đầu chuẩn bị.</p>
      : <>
        <p className="text-sm font-semibold text-red-700">Chưa đủ nguyên liệu để bắt đầu chuẩn bị.</p>
        <ul className="mt-2 space-y-1.5">
          {stock.shortages.map((shortage) => <li key={shortage.materialId} className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words text-text-primary">{shortage.materialName}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums text-red-700">thiếu {formatAmount(shortage.shortBy, shortage.unitOfMeasure)}</span>
          </li>)}
        </ul>
      </>}
  </Card>;
}

/** The required cancel reason; it is saved in the status history and shown in the cancellation block. */
function CancelOrderDialog({ saving, error, onClose, onCancel }: {
  saving: boolean;
  error: string;
  onClose: () => void;
  onCancel: (note: string, requestedByCustomer: boolean) => Promise<boolean>;
}) {
  const [note, setNote] = useState("");
  const [initiator, setInitiator] = useState("");
  // The page's last message may be about something else (e.g. a refused confirm); show only this prompt's own.
  const [submitted, setSubmitted] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // autoFocus does not survive showModal(), which runs after it and focuses the Close button.
  useEffect(() => noteRef.current?.focus(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim() || !initiator) return;
    setSubmitted(true);
    if (await onCancel(note.trim(), initiator === "customer")) onClose();
  }

  return <ModalDialog
    title="Hủy đơn hàng"
    onClose={() => { if (!saving) onClose(); }}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" disabled={saving} onClick={onClose} className="min-h-11 rounded-lg border border-neutral-border px-4 text-sm font-semibold text-text-secondary">Quay lại</Button>
      <Button type="submit" form="cancel-order-form" disabled={saving || !note.trim() || !initiator} className="min-h-11 rounded-lg bg-red-700 px-5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Đang hủy…" : "Xác nhận hủy đơn"}</Button>
    </div>}
  >
    <form id="cancel-order-form" onSubmit={(event) => void submit(event)} className="space-y-3">
      <p className="text-sm text-text-muted">Lý do là bắt buộc. Nó được lưu trong lịch sử đơn hàng và khách hàng cũng thấy được.</p>
      <label className="flex flex-col gap-1 text-sm font-semibold">Ai yêu cầu hủy?
        <select required value={initiator} onChange={(event) => setInitiator(event.target.value)} className="min-h-11 rounded-lg border border-neutral-border px-3">
          <option value="">Chọn người yêu cầu</option><option value="shop">Cửa hàng</option><option value="customer">Khách hàng</option>
        </select>
      </label>
      <p className="text-sm text-text-secondary">{initiator === "customer" ? "Lưu yêu cầu hủy từ khách hàng vào lịch sử. Hủy đơn COD trước khi chuẩn bị không cộng điểm phạt." : "Cửa hàng hủy không cộng điểm phạt cho khách."}</p>
      {submitted && error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">Lý do hủy đơn
        <textarea ref={noteRef} required rows={5} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Nhập lý do hủy đơn…" className="resize-y rounded-lg border border-neutral-border bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-primary" />
      </label>
    </form>
  </ModalDialog>;
}

/** BR-PAY-13: who carries the COD cash. Asked when a COD order with something to collect goes out. */
function CourierDialog({ saving, error, onClose, onSubmit }: {
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (courier: CourierInput) => Promise<boolean>;
}) {
  const [courierReference, setReference] = useState("");
  const [courierName, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const ready = courierReference.trim() !== "" && courierName.trim() !== "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    setSubmitted(true);
    if (await onSubmit({ courierReference: courierReference.trim(), courierName: courierName.trim() })) onClose();
  }

  const inputClass = "min-h-11 rounded-lg border border-neutral-border bg-white px-3 text-sm font-normal outline-none focus:border-primary";
  return <ModalDialog
    title="Bắt đầu giao hàng"
    onClose={() => { if (!saving) onClose(); }}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" disabled={saving} onClick={onClose} className="min-h-11 rounded-lg border border-neutral-border px-4 text-sm font-semibold text-text-secondary">Quay lại</Button>
      <Button type="submit" form="courier-form" disabled={saving || !ready} className="min-h-11 rounded-lg bg-primary px-5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Đang cập nhật…" : "Bắt đầu giao"}</Button>
    </div>}
  >
    <form id="courier-form" onSubmit={(event) => void submit(event)} className="space-y-3">
      <p className="text-sm text-text-muted">Đơn COD: người giao sẽ thu tiền của khách và nộp lại cho cửa hàng. Ghi rõ ai giao để đối soát.</p>
      {submitted && error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">Mã người/đơn vị giao
        <input required maxLength={50} value={courierReference} onChange={(event) => setReference(event.target.value)} placeholder="VD: GHN-01" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-secondary">Tên người/đơn vị giao
        <input required maxLength={100} value={courierName} onChange={(event) => setName(event.target.value)} placeholder="VD: Nguyễn Văn A" className={inputClass} />
      </label>
    </form>
  </ModalDialog>;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 overflow-hidden rounded-xl border border-neutral-border bg-white p-4 shadow-sm sm:p-5">
    <h3 className="mb-3 font-serif text-lg font-semibold text-text-primary">{title}</h3>
    {children}
  </section>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</dt><dd className="mt-1 break-words text-sm text-text-primary">{children}</dd></div>;
}
