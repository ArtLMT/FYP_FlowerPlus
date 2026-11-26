import { api, path, withQuery, type Page } from "@/lib/api";
import type { AccountStatus } from "./auth";

export interface PenaltyEntry {
  id: string; points: number; reason: string; orderId: string | null; actorId: string | null;
  createdAt: string; expiresAt: string; active: boolean;
}
export interface PenaltyReview { id: string; action: string; reason: string; actorId: string | null; createdAt: string }
export interface PenaltyStanding {
  userId: string; fullName: string; email: string; status: AccountStatus; activePoints: number; threshold: number;
  transactions: Page<PenaltyEntry>; reviews: Page<PenaltyReview>;
}
export const getMyPenalties = (page = 0, reviewPage = 0) =>
  api<PenaltyStanding>(withQuery("/api/users/me/penalties", { page, reviewPage }));
export const findCustomerPenalties = (email: string, page = 0, reviewPage = 0) =>
  api<PenaltyStanding>(withQuery("/api/admin/customers/penalties", { email, page, reviewPage }), {
    errors: { codes: { USER_NOT_FOUND: "Không tìm thấy tài khoản khách hàng với email này." } },
  });
export const reviewPenalty = (id: string, action: "lift" | "ban", reason: string) =>
  api<PenaltyStanding>(path`/api/admin/customers/${id}/penalties/${action}`, {
    method: "POST", body: { reason },
    errors: { codes: { PENALTY_INVALID_STATE: "Tài khoản không còn bị đình chỉ. Vui lòng tra cứu lại.", VALIDATION_FAILED: "Vui lòng nhập lý do từ 1 đến 1.000 ký tự." } },
  });
