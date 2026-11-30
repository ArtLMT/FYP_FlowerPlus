import type { FailedDeliveryReason, OrderStatus } from "@/lib/services/orders";

/** Change Order status labels, badge colours, and lifecycle button text in this file. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: "Chờ thanh toán",
  AWAITING_CONFIRMATION: "Chờ xác nhận",
  REQUESTED: "Đã yêu cầu",
  CHANGES_PROPOSED: "Đề xuất thay đổi",
  APPROVED: "Đã duyệt",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang chuẩn bị",
  READY: "Sẵn sàng giao",
  DELIVERING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
  PENDING_REFUND: "Chờ hoàn tiền",
  REFUNDED: "Đã hoàn tiền",
  FAILED_DELIVERY: "Giao thất bại",
};

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: "bg-amber-50 text-amber-800",
  AWAITING_CONFIRMATION: "bg-amber-50 text-amber-800",
  REQUESTED: "bg-neutral-raised text-text-secondary",
  CHANGES_PROPOSED: "bg-neutral-raised text-text-secondary",
  APPROVED: "bg-tertiary text-primary-deep",
  CONFIRMED: "bg-tertiary text-primary-deep",
  PREPARING: "bg-tertiary text-primary-deep",
  READY: "bg-accent-sage-light text-text-primary",
  DELIVERING: "bg-blue-50 text-blue-800",
  COMPLETED: "bg-accent-sage-light text-text-primary",
  CANCELLED: "bg-red-100 text-red-800 ring-1 ring-inset ring-red-200",
  PENDING_REFUND: "bg-amber-50 text-amber-800",
  REFUNDED: "bg-neutral-raised text-text-secondary",
  FAILED_DELIVERY: "bg-red-100 text-red-800 ring-1 ring-inset ring-red-200",
};

export const ADVANCE_LABELS: Partial<Record<OrderStatus, string>> = {
  AWAITING_CONFIRMATION: "Xác nhận & bắt đầu chuẩn bị",
  CONFIRMED: "Bắt đầu chuẩn bị",
  PREPARING: "Đánh dấu sẵn sàng",
  READY: "Đã giao cho đơn vị vận chuyển",
  DELIVERING: "Xác nhận khách đã nhận",
};

export const MANAGED_ORDER_STATUSES: OrderStatus[] = [
  "AWAITING_PAYMENT",
  "AWAITING_CONFIRMATION",
  "REQUESTED",
  "CHANGES_PROPOSED",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "DELIVERING",
  "COMPLETED",
  "CANCELLED",
  "PENDING_REFUND",
  "REFUNDED",
  "FAILED_DELIVERY",
];

/** Same wording the backend writes into the history note (FailedDeliveryReason.java). */
export const FAILED_DELIVERY_REASONS: { value: FailedDeliveryReason; label: string; customerFault: boolean }[] = [
  { value: "CUSTOMER_REFUSED", label: "Khách từ chối nhận hàng", customerFault: true },
  { value: "CUSTOMER_UNREACHABLE", label: "Không liên lạc được người nhận", customerFault: true },
  { value: "WRONG_ADDRESS", label: "Sai địa chỉ giao hàng", customerFault: true },
  { value: "COURIER_PROBLEM", label: "Sự cố từ đơn vị vận chuyển", customerFault: false },
  { value: "DAMAGED_IN_TRANSIT", label: "Hoa bị hư hỏng khi vận chuyển", customerFault: false },
  { value: "SHOP_FAULT", label: "Lỗi từ cửa hàng", customerFault: false },
];
