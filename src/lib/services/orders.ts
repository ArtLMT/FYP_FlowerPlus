import { api, groupFieldErrors, path, withQuery, type ApiError, type ErrorMessages, type Page } from "@/lib/api";
import type { MaterialType, MaterialUnit } from "@/lib/services/materials";
import type { PublicProductType } from "@/lib/services/products";
import { voucherRefusalMessage } from "@/lib/services/vouchers";

export type OrderStatus =
  | "AWAITING_PAYMENT"
  | "AWAITING_CONFIRMATION"
  | "REQUESTED"
  | "CHANGES_PROPOSED"
  | "APPROVED"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "DELIVERING"
  | "COMPLETED"
  | "CANCELLED"
  | "PENDING_REFUND"
  | "REFUNDED"
  | "FAILED_DELIVERY";

export type PlacedOrderStatus = OrderStatus;

export type OrderType = "STANDARD" | "CUSTOM";

/** COD is the default; ONLINE is the simulated gateway (no real money moves). */
export type PaymentMethod = "COD" | "ONLINE";

/**
 * An online order's payment facts; null for COD. `dueAt` is set only while payment is awaited;
 * `refundDue` is true while the shop still owes the money back.
 */
export interface OnlinePayment {
  dueAt: string | null;
  refundDue: boolean;
  /** What the simulated gateway received (`payment.amount`), the amount a refund returns. Staff screens only. */
  paidAmount?: number | null;
}

export type TermsState = "REQUESTED" | "PENDING" | "ACCEPTED" | "DECLINED" | "REPLACED";

/** One version of a custom order's terms; a snapshot that never changes after it is written. */
export interface CustomOrderTerms {
  termsNo: number;
  state: TermsState;
  arrangementTypeId: string;
  arrangementTypeName: string;
  labourFee: number;
  materialsSubtotal: number;
  price: number;
  note: string | null;
  responseNote: string | null;
  createdAt: string;
  respondedAt: string | null;
  materials: {
    materialId: string;
    materialName: string;
    materialType: MaterialType;
    unitOfMeasure: MaterialUnit;
    unitPrice: number;
    quantity: number;
  }[];
}

/** `allTerms` is staff-only; a customer gets the agreed terms and the waiting proposal. */
export interface CustomOrderDetails {
  agreed: CustomOrderTerms | null;
  pending: CustomOrderTerms | null;
  allTerms: CustomOrderTerms[] | null;
}

export type DeliveryTimeSlot = "MORNING" | "NOON" | "AFTERNOON" | "EVENING";

/** The server's delivery slots, in shop time. The picker offers a slot until it starts; it is only a wish. */
export const DELIVERY_SLOTS: { slot: DeliveryTimeSlot; label: string; startMinutes: number }[] = [
  { slot: "MORNING", label: "9:00 – 12:00", startMinutes: 9 * 60 },
  { slot: "NOON", label: "12:00 – 15:00", startMinutes: 12 * 60 },
  { slot: "AFTERNOON", label: "15:00 – 18:00", startMinutes: 15 * 60 },
  { slot: "EVENING", label: "18:00 – 21:00", startMinutes: 18 * 60 },
];

export const deliverySlotLabel = (slot: DeliveryTimeSlot) =>
  DELIVERY_SLOTS.find((candidate) => candidate.slot === slot)?.label ?? slot;

/** The Order exactly as the server created it, with the prices it fixed. */
export interface PlacedOrder {
  id: string;
  status: PlacedOrderStatus;
  type: OrderType;
  deliveryDate: string | null;
  deliveryTimeSlot: DeliveryTimeSlot | null;
  /** Built by the server; null when the customer stated no wish. */
  deliveryWishText: string | null;
  customerNote: string | null;
  address: { recipientName: string; recipientPhone: string; deliveryAddress: string };
  lines: {
    /** Null on an approved custom order's line. */
    productId: string | null;
    productName: string;
    productType: PublicProductType | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  shippingFee: number;
  voucherCode: string | null;
  voucherDiscountType: "FIXED" | "PERCENTAGE" | null;
  voucherDiscountValue: number | null;
  voucherDiscountAmount: number | null;
  total: number;
  createdAt: string;
}

/* ── Customer's own orders ──────────────────────── */

/** The statuses a customer can see: READY is internal and comes back as PREPARING. */
export type CustomerOrderStatus = Exclude<OrderStatus, "READY">;

export interface CustomerOrderSummary {
  id: string;
  status: CustomerOrderStatus;
  type: OrderType;
  deliveryDate: string | null;
  deliveryTimeSlot: DeliveryTimeSlot | null;
  deliveryWishText: string | null;
  firstLine: {
    productId: string | null;
    productName: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string | null;
  } | null;
  lineCount: number;
  itemCount: number;
  total: number;
  createdAt: string;
}

export interface CustomerOrder {
  id: string;
  status: CustomerOrderStatus;
  /** True only before preparation starts. */
  canCancel: boolean;
  type: OrderType;
  deliveryDate: string | null;
  deliveryTimeSlot: DeliveryTimeSlot | null;
  deliveryWishText: string | null;
  custom: CustomOrderDetails | null;
  customerNote: string | null;
  address: { recipientName: string; recipientPhone: string; deliveryAddress: string };
  lines: {
    productId: string | null;
    productName: string;
    productType: PublicProductType | null;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    lineTotal: number;
    /** The product's current main image; null once it is no longer on sale. */
    imageUrl: string | null;
  }[];
  shippingFee: number;
  voucherCode: string | null;
  voucherDiscountType: "FIXED" | "PERCENTAGE" | null;
  voucherDiscountValue: number | null;
  voucherDiscountAmount: number | null;
  total: number;
  paymentMethod: PaymentMethod | (string & {});
  paymentStatus: string;
  paidAt: string | null;
  /** Null for COD. */
  online: OnlinePayment | null;
  createdAt: string;
  /** Oldest first; READY rows are left out. A cancellation carries its note. */
  history: { status: CustomerOrderStatus; note: string | null; createdAt: string }[];
}

const customerErrors: ErrorMessages = {
  codes: { ORDER_NOT_FOUND: "Không tìm thấy đơn hàng này." },
};

/** The signed-in account's orders, newest first. PREPARING also matches orders the shop marked ready. */
export function listMyOrders(query: { page: number; size: number; status?: CustomerOrderStatus }) {
  return api<Page<CustomerOrderSummary>>(withQuery("/api/orders", query), { errors: customerErrors });
}

/** Another account's order id answers ORDER_NOT_FOUND, like a missing one. */
export function getMyOrder(id: string) {
  return api<CustomerOrder>(path`/api/orders/${id}`, { errors: customerErrors });
}

const customerCancelErrors: ErrorMessages = {
  codes: {
    ORDER_NOT_FOUND: "Không tìm thấy đơn hàng này.",
    ORDER_INVALID_STATE: "Đơn hàng đã được cửa hàng xử lý nên không thể hủy nữa.",
  },
  fields: (fields) => groupFieldErrors(fields, ({ field }) =>
    field === "note" ? "Vui lòng nhập lý do hủy đơn." : "Thông tin chưa hợp lệ."),
};

/**
 * Cancels the signed-in account's own order before preparation starts; the reason is required.
 * `expectedStatus` is the status the customer sees; a changed order answers ORDER_INVALID_STATE.
 */
export function cancelMyOrder(id: string, note: string, expectedStatus: CustomerOrderStatus) {
  return api<CustomerOrder>(path`/api/orders/${id}/cancel`, {
    method: "POST",
    body: { note, expectedStatus },
    errors: customerCancelErrors,
  });
}

export interface PlaceOrderInput {
  addressId: string;
  deliveryDate?: string;
  deliveryTimeSlot?: DeliveryTimeSlot;
  customerNote?: string;
  /** The Cart version the customer reviewed. */
  cartVersion: number;
  /** Current payable Cart total the customer reviewed; the server recalculates and compares it. */
  expectedTotal: number;
  voucherCode?: string;
  /** Left out means COD. */
  paymentMethod?: PaymentMethod;
  /** A gift the buyer pays for: the recipient pays nothing, so COD is refused when an amount is due. Left out means false. */
  gift?: boolean;
}

/** A gift sent as COD with an amount due gets its own wording; anything else keeps the shared one. */
function placeOrderValidationMessage(error: ApiError): string {
  if (error.details.fields?.some((field) => field.rule === "GiftNeedsOnline")) {
    return "Đơn gửi tặng cần thanh toán trực tuyến vì người nhận không trả tiền. Hãy chọn thanh toán trực tuyến hoặc bỏ chọn gửi tặng.";
  }
  return "Một số thông tin chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.";
}

/**
 * Checkout (COD or simulated online). The reviewed total is sent only as a stale-price guard; the server recalculates it.
 */
export const placeOrder = (input: PlaceOrderInput) =>
  api<PlacedOrder>("/api/orders", {
    method: "POST",
    body: input,
    // Everything else uses the shared wording; a voucher refusal says why (PROM-BUG-03).
    errors: { codes: { VOUCHER_NOT_APPLICABLE: voucherRefusalMessage, VALIDATION_FAILED: placeOrderValidationMessage } },
  });

/** Backend contract used by the Admin Order table; this file intentionally contains no UI. */
export interface ManagementOrderSummary {
  id: string;
  status: OrderStatus;
  nextStatus: OrderStatus | null;
  canCancel: boolean;
  type: OrderType;
  deliveryDate: string | null;
  deliveryTimeSlot: DeliveryTimeSlot | null;
  deliveryWishText: string | null;
  recipientName: string;
  recipientPhone: string;
  total: number;
  createdAt: string;
}

/** The fixed list a failed delivery is recorded with (BR-STATUS-11). */
export type FailedDeliveryReason =
  | "CUSTOMER_REFUSED"
  | "CUSTOMER_UNREACHABLE"
  | "WRONG_ADDRESS"
  | "COURIER_PROBLEM"
  | "DAMAGED_IN_TRANSIT"
  | "SHOP_FAULT";

export interface ManagementOrder extends ManagementOrderSummary {
  customerId: string;
  /** Only an order being delivered can fail (BR-STATUS-05). */
  canFailDelivery: boolean;
  failedDeliveryReason: FailedDeliveryReason | null;
  custom: CustomOrderDetails | null;
  customerNote: string | null;
  address: { recipientName: string; recipientPhone: string; deliveryAddress: string };
  lines: PlacedOrder["lines"];
  shippingFee: number;
  voucherCode: string | null;
  voucherDiscountType: "FIXED" | "PERCENTAGE" | null;
  voucherDiscountValue: number | null;
  voucherDiscountAmount: number | null;
  paymentMethod: PaymentMethod | string;
  paymentStatus: string;
  paidAt: string | null;
  /** Null for COD. */
  online: OnlinePayment | null;
  /** Tracking code and carrier staff typed at the handover; for COD the carrier owes the shop the cash (BR-PAY-13). */
  courierReference: string | null;
  courierName: string | null;
  /** The next step is the handover: every order needs the tracking code and carrier typed (no GHN booking since 30 Nov 2026). */
  needsCourier: boolean;
  /** Completed COD with something to collect: the shop can record cash received. */
  /**
   * hasArea: the address has a GHN area (used for the checkout fee only; the handover never books GHN).
   * The rest is set only on orders booked with GHN before 30 Nov 2026; fee is what GHN charges the shop.
   */
  ghn: { hasArea: boolean; orderCode: string | null; fee: number | null; expectedDeliveryAt: string | null; status?: string | null };
  /** "Hủy do cửa hàng không thể hoàn thành" is available: Preparing or Ready, no GHN shipment. */
  canStoreCancel?: boolean;
  /** Start Preparing is next and the buyer has not confirmed by phone yet (a custom order confirms at approval). */
  needsBuyerConfirmation?: boolean;
  /** When the buyer's confirmation was recorded; null on older orders or before it. */
  buyerConfirmedAt?: string | null;
  buyerConfirmedBy?: string | null;
  history: {
    oldStatus: OrderStatus | null;
    newStatus: OrderStatus;
    changedBy: string | null;
    note: string | null;
    createdAt: string;
  }[];
}

const managementErrors: ErrorMessages = {
  codes: {
    ORDER_NOT_FOUND: "Không tìm thấy đơn hàng này.",
    ORDER_INVALID_STATE: "Đơn hàng đã thay đổi trạng thái. Hãy tải lại trước khi thao tác.",
    // Confirming takes the materials now, all or nothing (BR-INV-15); the stock alert names what is short.
    INSUFFICIENT_STOCK: "Kho chưa đủ nguyên liệu để chuẩn bị đơn này. Hãy nhập lô hàng còn thiếu rồi xác nhận lại.",
    CONCURRENT_MODIFICATION: "Kho hoặc đơn hàng đang được cập nhật cùng lúc. Vui lòng thử lại.",
    // Staff see GHN's own reason; the Order stays Ready, so they can retry or fix the address.
    SHIPPING_PROVIDER_FAILED: (error) =>
      `Không tạo được đơn GHN — ${error.serverMessage ?? "Giao Hàng Nhanh không phản hồi."} Đơn vẫn ở trạng thái Sẵn sàng giao.`,
  },
  fields: (fields) => groupFieldErrors(fields, ({ field }) =>
    field === "note" ? "Vui lòng nhập ghi chú hủy đơn."
      : field === "courierReference" ? "Vui lòng nhập mã đơn vị giao hàng (tối đa 50 ký tự)."
        : field === "courierName" ? "Vui lòng nhập tên người/đơn vị giao hàng (tối đa 100 ký tự)."
          : field === "buyerConfirmed" ? "Cần gọi người đặt và ghi nhận người đặt đã xác nhận trước khi chuẩn bị."
            : field === "ghnReconciled" ? "Kết quả GHN chưa phải đã giao. Hãy đối chiếu với GHN trước khi hoàn tất."
              : field === "buyerContact" ? "Vui lòng ghi diễn biến liên hệ với người đặt."
                : field === "basis" ? "Vui lòng ghi căn cứ kết luận lỗi do khách."
                  : field === "reason" ? "Vui lòng nhập lý do (tối đa 1000 ký tự)."
                    : "Thông tin chưa hợp lệ."),
};

export interface CourierInput {
  courierReference: string;
  courierName: string;
}

/** Everything a step may need: the courier (COD to Delivering), the buyer's confirmation (Start Preparing), the GHN check (Completed). */
export type AdvanceInput = Partial<CourierInput> & {
  buyerConfirmed?: boolean;
  buyerConfirmationNote?: string;
  ghnReconciled?: boolean;
};

/** A customer-fault failed delivery needs both (plan 29 Nov §3). */
export interface FaultEvidence {
  buyerContact: string;
  basis: string;
}

export function listManagementOrders(query: {
  page: number;
  size: number;
  status?: OrderStatus;
  type?: OrderType;
  sort?: "createdAt" | "deliveryWish";
}) {
  return api<Page<ManagementOrderSummary>>(withQuery("/api/manage/orders", query), { errors: managementErrors });
}

/** GHN's reading of where the parcel is. `stage` collapses GHN's 23 status strings to seven. */
export type ShipmentStage =
  | "PICKING" | "IN_TRANSIT" | "DELIVERED" | "RETURNING" | "RETURNED" | "CANCELLED" | "PROBLEM" | "UNKNOWN";

export interface ShipmentEvent {
  /** GHN's event type: "create" or "switch_status". */
  type: string;
  ghnStatus: string | null;
  stage: ShipmentStage;
  /** Why a delivery or return failed; GHN sets it only for failure statuses. */
  reason: string | null;
  reasonCode: string | null;
  /** When GHN recorded it, not when FlowerPlus heard of it. */
  at: string;
}

/**
 * `booked` is false when GHN never carried this order (no GHN area, or not yet handed over): show
 * nothing rather than an empty timeline. `stale` means the shipment is booked but GHN has reported
 * nothing since — normally a webhook that has not arrived, so the sync button is the way forward.
 */
export interface OrderTracking {
  booked: boolean;
  ghnOrderCode: string | null;
  ghnStatus: string | null;
  stage: ShipmentStage | null;
  statusAt: string | null;
  expectedDeliveryAt: string | null;
  stale: boolean;
  events: ShipmentEvent[];
}

export function getManagementTracking(id: string) {
  return api<OrderTracking>(path`/api/manage/orders/${id}/tracking`, { errors: managementErrors });
}

const syncErrors: ErrorMessages = {
  codes: {
    ORDER_NOT_FOUND: "Không tìm thấy đơn hàng này.",
    SHIPMENT_NOT_BOOKED: "Đơn hàng chưa có vận đơn GHN để đồng bộ.",
    SHIPPING_PROVIDER_FAILED: "GHN đang không phản hồi. Vui lòng thử lại sau.",
  },
};

/** Asks GHN now instead of waiting for its callback. */
export function syncManagementTracking(id: string) {
  return api<OrderTracking>(path`/api/manage/orders/${id}/tracking/sync`, {
    method: "POST",
    errors: syncErrors,
  });
}

export function getMyTracking(id: string) {
  return api<OrderTracking>(path`/api/orders/${id}/tracking`, { errors: customerErrors });
}

export function getManagementOrder(id: string) {
  return api<ManagementOrder>(path`/api/manage/orders/${id}`, { errors: managementErrors });
}

/** Who placed the Order, read live from the account (not a snapshot). `phone` is null if never set. */
export interface BuyerContact {
  name: string;
  phone: string | null;
  email: string;
}

export function getBuyerContact(id: string) {
  return api<BuyerContact>(path`/api/manage/orders/${id}/buyer`, { errors: managementErrors });
}

/**
 * `expectedStatus` is the status on the staff member's screen; if the Order has moved since, the
 * server refuses with ORDER_INVALID_STATE instead of moving it again (BR-STATUS-12).
 */
export function advanceManagementOrder(id: string, expectedStatus: OrderStatus, input?: AdvanceInput) {
  return api<ManagementOrder>(path`/api/manage/orders/${id}/advance`, {
    method: "POST",
    body: { expectedStatus, ...input },
    errors: managementErrors,
  });
}

/** Delivering → Failed Delivery, final (BR-STATUS-10). The note is optional detail; `evidence` only for a customer fault. */
export function failManagementDelivery(id: string, reason: FailedDeliveryReason, note: string, expectedStatus: OrderStatus, evidence?: FaultEvidence) {
  return api<ManagementOrder>(path`/api/manage/orders/${id}/failed-delivery`, {
    method: "POST",
    body: { reason, note: note || null, expectedStatus, ...evidence },
    errors: managementErrors,
  });
}

/** "Hủy do cửa hàng không thể hoàn thành": Preparing or Ready before handover; the reason is required. */
export function storeCancelManagementOrder(id: string, reason: string, expectedStatus: OrderStatus) {
  return api<ManagementOrder>(path`/api/manage/orders/${id}/store-cancel`, {
    method: "POST",
    body: { reason, expectedStatus },
    errors: managementErrors,
  });
}

export function cancelManagementOrder(id: string, note: string, expectedStatus: OrderStatus, requestedByCustomer = false) {
  return api<ManagementOrder>(path`/api/manage/orders/${id}/cancel`, {
    method: "POST",
    body: { note, expectedStatus, requestedByCustomer },
    errors: managementErrors,
  });
}

/** Admin only: orders paid online that still owe the money back (Pending Refund, or a refundable Failed Delivery). */
export function listRefundsDue(query: { page: number; size: number }) {
  return api<Page<ManagementOrderSummary>>(withQuery("/api/admin/orders/refunds-due", query), { errors: managementErrors });
}

const refundErrors: ErrorMessages = {
  codes: {
    ...managementErrors.codes,
    ORDER_INVALID_STATE: "Đơn hàng không còn ở trạng thái cần hoàn tiền. Hãy tải lại trước khi thao tác.",
  },
  fields: () => ({ note: ["Ghi chú tối đa 500 ký tự."] }),
};

/** Records the simulated refund (Admin only); no money moves. A refunded Failed Delivery keeps its status. */
export function refundManagementOrder(id: string, expectedStatus: OrderStatus, note: string) {
  return api<ManagementOrder>(path`/api/admin/orders/${id}/refund`, {
    method: "POST",
    body: { expectedStatus, note: note || null },
    errors: refundErrors,
  });
}
