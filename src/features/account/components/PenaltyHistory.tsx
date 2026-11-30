"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";
import type { PenaltyStanding } from "@/lib/services/penalties";
import { formatShopDateTime } from "@/lib/utils";

const statuses: Record<string, string> = { ACTIVE: "Đang hoạt động", SUSPENDED: "Bị đình chỉ", BANNED: "Đã khóa vĩnh viễn", PENDING: "Chưa xác minh" };
const actions: Record<string, string> = { SUSPENDED: "Đình chỉ tự động", LIFTED: "Gỡ đình chỉ", BANNED: "Khóa vĩnh viễn" };

export default function PenaltyHistory({ standing: s, admin = false, loading, onPage, onReviewPage }: {
  standing: PenaltyStanding; admin?: boolean; loading: boolean;
  onPage: (page: number) => void; onReviewPage: (page: number) => void;
}) {
  return <div className="space-y-4">
    <p className="font-semibold">{statuses[s.status]} · <span className={s.activePoints >= s.threshold ? "text-red-700" : "text-text-primary"}>{s.activePoints} / {s.threshold} điểm phạt đang hiệu lực</span></p>
    <p className="text-sm text-text-secondary">Điểm hết hiệu lực sau 6 tháng. Đủ 12 điểm sẽ bị đình chỉ; điểm hết hạn không tự gỡ đình chỉ. Cửa hàng xem xét trước khi mở lại tài khoản.</p>
    <p className="text-sm text-text-secondary">Điểm phạt chỉ phát sinh khi đơn thanh toán khi nhận hàng (còn tiền phải thu) giao không thành do khách: 6 điểm. Đơn đã thanh toán trực tuyến, đơn 0 ₫ và việc hủy đơn trước khi chuẩn bị không cộng điểm. Điểm đã ghi trước đây giữ nguyên.</p>
    <h3 className="font-semibold">Lịch sử điểm phạt</h3>
    {s.transactions.content.length === 0 ? <p className="text-sm text-text-muted">Chưa có điểm phạt.</p> : <ul className="divide-y divide-neutral-border">
      {s.transactions.content.map((entry) => <li key={entry.id} className="space-y-1 py-3 text-sm">
        <p><strong>+{entry.points} điểm</strong> · {entry.active ? "Đang hiệu lực" : "Hết hiệu lực"} · {entry.reason}</p>
        <p className="text-text-secondary">Ghi nhận {formatShopDateTime(entry.createdAt)} · Hết hạn {formatShopDateTime(entry.expiresAt)}</p>
        {entry.orderId && <Link className="font-semibold text-primary-deep underline" href={admin ? `/admin?section=orders&order=${entry.orderId}` : `/account/orders/${entry.orderId}`}>Xem đơn #{entry.orderId.slice(0, 8).toUpperCase()}</Link>}
      </li>)}
    </ul>}
    <Pager page={s.transactions.page} total={s.transactions.totalPages} loading={loading} onPage={onPage} label="điểm phạt" />
    <h3 className="font-semibold">Lịch sử xử lý tài khoản</h3>
    {s.reviews.content.length === 0 ? <p className="text-sm text-text-muted">Chưa có lần xử lý nào.</p> : <ul className="divide-y divide-neutral-border">
      {s.reviews.content.map((review) => <li key={review.id} className="py-3 text-sm"><strong>{actions[review.action] ?? review.action}</strong> · {formatShopDateTime(review.createdAt)}<p className="whitespace-pre-wrap">{review.reason}</p></li>)}
    </ul>}
    <Pager page={s.reviews.page} total={s.reviews.totalPages} loading={loading} onPage={onReviewPage} label="xử lý tài khoản" />
  </div>;
}

function Pager({ page, total, loading, onPage, label }: { page: number; total: number; loading: boolean; onPage: (page: number) => void; label: string }) {
  if (total < 2) return null;
  return <nav aria-label={`Trang ${label}`} className="flex items-center gap-3 text-sm">
    <Button disabled={loading || page === 0} onClick={() => onPage(page - 1)} className="min-h-11 rounded-lg border px-3 disabled:opacity-50">Trước</Button>
    <span>{page + 1} / {total}</span>
    <Button disabled={loading || page + 1 >= total} onClick={() => onPage(page + 1)} className="min-h-11 rounded-lg border px-3 disabled:opacity-50">Tiếp</Button>
  </nav>;
}
