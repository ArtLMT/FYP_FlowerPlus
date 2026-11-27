import { api, path, type ErrorMessages } from "@/lib/api";
import type { CustomerOrderStatus } from "@/lib/services/orders";

/** The simulated gateway: one attempt is one try to pay one order. No real money moves. */

export type PaymentAttemptStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface PaymentAttempt {
  attemptId: string;
  status: PaymentAttemptStatus;
  amount: number;
  orderId: string;
  orderCode: string;
  orderStatus: CustomerOrderStatus;
  /** Null once the order no longer awaits payment. */
  dueAt: string | null;
}

const errors: ErrorMessages = {
  codes: {
    ORDER_NOT_FOUND: "Không tìm thấy đơn hàng này.",
    PAYMENT_ATTEMPT_NOT_FOUND: "Không tìm thấy lần thanh toán này.",
    PAYMENT_ATTEMPT_RESOLVED: "Lần thanh toán này đã có kết quả khác. Hãy tải lại trang.",
    PAYMENT_NOT_ACCEPTED: "Đơn hàng không còn chờ thanh toán (đã thanh toán, đã hủy hoặc đã quá hạn).",
  },
};

/** Returns the order's open attempt, or opens a new one. Refreshing never creates a second one. */
export const startPaymentAttempt = (orderId: string) =>
  api<PaymentAttempt>(path`/api/orders/${orderId}/payment-attempts`, { method: "POST", errors });

export const getPaymentAttempt = (attemptId: string) =>
  api<PaymentAttempt>(path`/api/payment-attempts/${attemptId}`, { errors });

/** Stands in for the gateway's callback: the page's two buttons call this. */
export const reportPaymentResult = (attemptId: string, result: "SUCCESS" | "FAILURE") =>
  api<PaymentAttempt>(path`/api/payment-simulator/attempts/${attemptId}/result`, {
    method: "POST",
    body: { result },
    errors,
  });
