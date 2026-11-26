"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import ModalDialog from "@/components/ui/ModalDialog";
import PenaltyHistory from "@/features/account/components/PenaltyHistory";
import { useResource } from "@/lib/hooks/use-resource";
import { asApiError } from "@/lib/api";
import { findCustomerPenalties, reviewPenalty } from "@/lib/services/penalties";

export default function CustomerPenaltyManager() {
  const [draft, setDraft] = useState("");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(0);
  const [reviewPage, setReviewPage] = useState(0);
  const [action, setAction] = useState<"lift" | "ban" | null>(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const resource = useResource(() => findCustomerPenalties(email, page, reviewPage), email ? `customer:${email}:${page}:${reviewPage}` : null);
  const standing = !resource.error && resource.data?.email.toLowerCase() === email ? resource.data : undefined;

  function search(event: FormEvent) {
    event.preventDefault(); setPage(0); setReviewPage(0); setError("");
    const next = draft.trim().toLowerCase();
    if (next === email) resource.reload(); else setEmail(next);
  }
  async function review(event: FormEvent) {
    event.preventDefault();
    if (!standing || !action || !reason.trim() || saving) return;
    setSaving(true); setError("");
    try {
      await reviewPenalty(standing.userId, action, reason.trim());
      setAction(null); setPage(0); setReviewPage(0); resource.reload();
    } catch (cause) { setError(asApiError(cause).message); }
    finally { setSaving(false); }
  }

  return <section className="space-y-5 rounded-2xl border border-neutral-border bg-white p-5 sm:p-6">
    <form onSubmit={search} className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">Email khách hàng
        <input type="email" required value={draft} onChange={(event) => setDraft(event.target.value)} className="min-h-11 rounded-lg border border-neutral-border px-3 font-normal" />
      </label>
      <Button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-primary px-5 font-semibold text-white">Tra cứu</Button>
    </form>
    {resource.loading && <p role="status">Đang tải…</p>}
    {resource.error && <p role="alert" className="text-red-700">{resource.error.message}</p>}
    {standing && <div className="space-y-4">
      <h2 className="font-serif text-2xl">{standing.fullName}</h2><p className="text-sm text-text-secondary">{standing.email}</p>
      <PenaltyHistory standing={standing} admin loading={resource.loading} onPage={setPage} onReviewPage={setReviewPage} />
      {standing.status === "SUSPENDED" && <div className="flex flex-wrap gap-3">
        <Button disabled={resource.loading} onClick={() => { setAction("lift"); setReason(""); setError(""); }} className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-white">Gỡ đình chỉ</Button>
        <Button disabled={resource.loading} onClick={() => { setAction("ban"); setReason(""); setError(""); }} className="min-h-11 rounded-lg border border-red-700 px-4 font-semibold text-red-700">Khóa vĩnh viễn</Button>
      </div>}
    </div>}
    {action && <ModalDialog title={action === "lift" ? "Gỡ đình chỉ" : "Khóa tài khoản vĩnh viễn"} onClose={() => { if (!saving) setAction(null); }} footer={<Button type="submit" form="penalty-review" disabled={saving || !reason.trim()} className="min-h-11 rounded-lg bg-primary px-5 font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu…" : "Xác nhận"}</Button>}>
      <form id="penalty-review" onSubmit={(event) => void review(event)} className="space-y-4">
        <p className="text-sm">{action === "lift" ? "Điểm đang hiệu lực vẫn được giữ. Một lần vi phạm mới có thể làm tài khoản bị đình chỉ lại." : "Tài khoản sẽ không thể đăng nhập và không thể mở khóa lại."}</p>
        <label className="flex flex-col gap-1 text-sm font-semibold">Lý do xem xét<textarea required maxLength={1000} rows={4} value={reason} onChange={(event) => setReason(event.target.value)} className="rounded-lg border border-neutral-border p-3 font-normal" /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
      </form>
    </ModalDialog>}
  </section>;
}
