"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { useFeedbackToast } from "@/lib/hooks/use-feedback-toast";
import { useResource } from "@/lib/hooks/use-resource";
import { asApiError } from "@/lib/api";
import { assignManagedVoucher, createManagedVoucher, listManagedVouchers, setManagedVoucherActive, updateManagedVoucher, type ManagedVoucher, type VoucherState } from "@/lib/services/vouchers";
import { formatCalendarDate, formatVND, instantToShopWallTime, shopToday, shopWallTimeToInstant, voucherLastValidShopDate } from "@/lib/utils";

const INPUT = "min-h-11 rounded-lg border border-neutral-border bg-white px-3 py-2 text-sm font-normal text-text-primary outline-none focus:border-primary disabled:bg-neutral-canvas disabled:text-text-muted";
const LABEL = "flex flex-col gap-1 text-sm font-semibold text-text-secondary";
/** The amount columns are NUMERIC(12,0): at most 12 digits (PROM-BUG-02). */
const MAX_AMOUNT = "999999999999";
const PRIMARY = "min-h-11 rounded-lg bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover";
const SECONDARY = "min-h-11 rounded-lg border border-neutral-border bg-white px-4 text-sm font-semibold text-text-primary hover:border-primary";

const STATE_LABELS: Record<VoucherState, string> = {
  ACTIVE: "Đang dùng được",
  INACTIVE: "Chưa kích hoạt",
  UPCOMING: "Sắp bắt đầu",
  EXHAUSTED: "Hết lượt",
  EXPIRED: "Đã hết hạn",
};
const STATE_STYLES: Record<VoucherState, string> = {
  ACTIVE: "bg-accent-sage-light text-text-primary",
  INACTIVE: "bg-neutral-raised text-text-secondary",
  UPCOMING: "bg-blue-50 text-blue-800",
  EXHAUSTED: "bg-amber-50 text-amber-800",
  EXPIRED: "bg-red-50 text-red-800",
};

type EditForm = {
  voucher: ManagedVoucher;
  discountType: string; discountValue: string; minimumOrderAmount: string; activeFrom: string;
  expiresOn: string; maxRedemptions: string; oncePerCustomer: boolean; audience: string;
};

/** "" → null (no total limit); anything else is sent as a number for the server to check. */
const limitValue = (text: string) => (text.trim() === "" ? null : Number(text));

const usageText = (voucher: ManagedVoucher) => voucher.maxRedemptions === null
  ? `${voucher.unreleasedRedemptions} lượt đã dùng · không giới hạn`
  : `${voucher.unreleasedRedemptions}/${voucher.maxRedemptions} lượt đã dùng`;

/**
 * Vouchers (decision record 2026-11-22): the total limit is optional and a voucher may be limited to
 * one use per customer; an expired voucher can be given a new expiry ("Gia hạn") and comes back
 * Inactive. Each card has one highlighted next step: Kích hoạt, Gia hạn or Tăng giới hạn.
 */
export default function VoucherManager() {
  const resource = useResource(listManagedVouchers, "promotion:managed-vouchers");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { showToast } = useToast();
  useFeedbackToast("error", error);
  useFeedbackToast("success", message);
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [form, setForm] = useState({ code: "", discountType: "FIXED", discountValue: "", minimumOrderAmount: "0", activeFrom: "", expiresOn: "", maxRedemptions: "", oncePerCustomer: true, audience: "PUBLIC" });

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await createManagedVoucher({
        ...form, code: form.code.trim().toUpperCase(), discountValue: Number(form.discountValue),
        minimumOrderAmount: Number(form.minimumOrderAmount),
        activeFrom: form.activeFrom ? shopWallTimeToInstant(form.activeFrom) : null,
        maxRedemptions: limitValue(form.maxRedemptions),
      });
      setForm({ ...form, code: "", discountValue: "", minimumOrderAmount: "0", activeFrom: "", expiresOn: "", maxRedemptions: "" });
      resource.reload(); setMessage("Đã tạo voucher. Bấm “Kích hoạt” khi muốn khách dùng được.");
    } catch (cause) { setError(asApiError(cause).message); } finally { setBusy(false); }
  }
  async function toggle(voucher: ManagedVoucher) {
    setBusy(true); setError(""); setMessage("");
    try {
      await setManagedVoucherActive(voucher.id, voucher.version, voucher.status !== "ACTIVE");
      resource.reload(); setMessage(voucher.status === "ACTIVE" ? `Đã tắt ${voucher.code}.` : `Đã kích hoạt ${voucher.code}.`);
    } catch (cause) { setError(asApiError(cause).message); } finally { setBusy(false); }
  }
  async function assign(voucher: ManagedVoucher, email: string) {
    setBusy(true); setError(""); setMessage("");
    try { const result = await assignManagedVoucher(voucher.id, email); if (result.matched) setMessage(`Đã gán mã cho ${result.email}.`); else showToast("warning", "Không tìm thấy tài khoản Customer đủ điều kiện cho email này."); resource.reload(); }
    catch (cause) { setError(asApiError(cause).message); }
    finally { setBusy(false); }
  }
  async function saveEdit(event: React.FormEvent) {
    event.preventDefault(); if (!editing) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await updateManagedVoucher(editing.voucher.id, {
        version: editing.voucher.version, discountType: editing.discountType,
        discountValue: Number(editing.discountValue), minimumOrderAmount: Number(editing.minimumOrderAmount),
        // The field shows minutes only; send the stored instant (with its seconds) when it was not changed,
        // or the server sees a changed start and refuses a voucher already used on an Order.
        activeFrom: editing.activeFrom === instantToShopWallTime(editing.voucher.activeFrom)
          ? editing.voucher.activeFrom : shopWallTimeToInstant(editing.activeFrom),
        expiresOn: editing.expiresOn,
        maxRedemptions: limitValue(editing.maxRedemptions), oncePerCustomer: editing.oncePerCustomer, audience: editing.audience,
      });
      const renewed = editing.voucher.state === "EXPIRED";
      setEditing(null); resource.reload();
      setMessage(renewed ? "Đã gia hạn voucher. Bấm “Kích hoạt” để khách dùng lại." : "Đã cập nhật voucher.");
    } catch (cause) { setError(asApiError(cause).message); } finally { setBusy(false); }
  }
  function editVoucher(voucher: ManagedVoucher) {
    setEditing({
      voucher, discountType: voucher.discountType, discountValue: String(voucher.discountValue),
      minimumOrderAmount: String(voucher.minimumOrderAmount), activeFrom: instantToShopWallTime(voucher.activeFrom),
      // An expired voucher opens with an empty date, so staff choose the new one on purpose.
      expiresOn: voucher.state === "EXPIRED" ? "" : voucherLastValidShopDate(voucher.expiresAt),
      maxRedemptions: voucher.maxRedemptions === null ? "" : String(voucher.maxRedemptions),
      oncePerCustomer: voucher.oncePerCustomer, audience: voucher.audience,
    });
  }

  /** The one highlighted next step for a card; the rest are plain. */
  function mainAction(voucher: ManagedVoucher) {
    if (voucher.state === "EXPIRED") return <Button type="button" disabled={busy} onClick={() => editVoucher(voucher)} className={PRIMARY}>Gia hạn</Button>;
    if (voucher.state === "EXHAUSTED") return <Button type="button" disabled={busy} onClick={() => editVoucher(voucher)} className={PRIMARY}>Tăng giới hạn</Button>;
    if (voucher.status !== "ACTIVE") return <Button type="button" disabled={busy} onClick={() => void toggle(voucher)} className={PRIMARY}>Kích hoạt</Button>;
    return null;
  }

  const fields = [
    ["code", "Mã voucher", "text"], ["discountValue", "Giá trị giảm", "number"], ["minimumOrderAmount", "Đơn tối thiểu (đ)", "number"], ["activeFrom", "Bắt đầu (giờ Việt Nam; để trống = ngay)", "datetime-local"], ["expiresOn", "Ngày hết hạn", "date"],
  ] as const;

  return <div className="space-y-6">
    <form onSubmit={create} className="grid gap-3 rounded-2xl border border-neutral-border bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-3">
      <h2 className="font-serif text-2xl sm:col-span-2 xl:col-span-3">Tạo voucher</h2>
      {fields.map(([key, label, type]) => <label key={key} className={LABEL}>{label}<input required={key !== "activeFrom"} type={type} min={type === "number" ? "0" : key === "expiresOn" ? shopToday() : undefined} step={type === "number" ? "1" : undefined} max={type === "number" ? MAX_AMOUNT : undefined} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className={INPUT} /></label>)}
      <label className={LABEL}>Giới hạn tổng lượt
        <input type="number" min="1" step="1" value={form.maxRedemptions} onChange={(event) => setForm({ ...form, maxRedemptions: event.target.value })} placeholder="Để trống = không giới hạn" className={INPUT} />
      </label>
      <label className={LABEL}>Loại giảm<select value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value })} className={INPUT}><option value="FIXED">Số tiền</option><option value="PERCENTAGE">Phần trăm</option></select></label>
      <label className={LABEL}>Đối tượng<select value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })} className={INPUT}><option value="PUBLIC">Công khai</option><option value="ASSIGNED">Được gán</option></select></label>
      <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold text-text-primary">
        <input type="checkbox" checked={form.oncePerCustomer} onChange={(event) => setForm({ ...form, oncePerCustomer: event.target.checked })} className="size-4 accent-[var(--color-primary)]" />
        Mỗi khách chỉ dùng 1 lần
      </label>
      <div className="flex items-end sm:col-span-2 xl:col-span-3"><Button disabled={busy} className={`${PRIMARY} px-5`}>Tạo voucher</Button></div>
    </form>

    {resource.error && <p role="alert" className="text-primary">{resource.error.message}</p>}
    <div className="space-y-3">{resource.data?.content.map((voucher) => {
      const locked = voucher.totalRedemptions > 0;
      const editingThis = editing?.voucher.id === voucher.id ? editing : null;
      const canAssign = voucher.state !== "EXPIRED" && voucher.state !== "EXHAUSTED";
      return <article key={voucher.id} className="rounded-2xl border border-neutral-border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m-0 font-mono text-lg font-bold tracking-wide">{voucher.code}</h3>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATE_STYLES[voucher.state]}`}>{STATE_LABELS[voucher.state]}</span>
              {voucher.oncePerCustomer && <span className="rounded-full bg-tertiary px-2.5 py-1 text-xs font-bold text-primary-deep">Mỗi khách 1 lần</span>}
              {voucher.audience === "ASSIGNED" && <span className="rounded-full bg-neutral-raised px-2.5 py-1 text-xs font-bold text-text-secondary">Được gán</span>}
            </div>
            <p className="m-0 mt-1.5 text-sm text-text-secondary">
              Giảm {voucher.discountType === "PERCENTAGE" ? `${voucher.discountValue}%` : formatVND(voucher.discountValue)}
              {voucher.minimumOrderAmount > 0 && ` cho đơn từ ${formatVND(voucher.minimumOrderAmount)}`}
              {" · "}{voucher.state === "EXPIRED" ? "hết hạn" : "hạn đến"} {formatCalendarDate(voucherLastValidShopDate(voucher.expiresAt))}
            </p>
            <p className="m-0 mt-0.5 text-xs text-text-muted">{usageText(voucher)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {voucher.status === "ACTIVE" && voucher.state !== "EXPIRED" && <Button type="button" disabled={busy} onClick={() => void toggle(voucher)} className="min-h-11 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50">Tắt</Button>}
            {voucher.state !== "EXPIRED" && voucher.state !== "EXHAUSTED" && <Button type="button" disabled={busy} onClick={() => editVoucher(voucher)} className={SECONDARY}>Sửa</Button>}
            {mainAction(voucher)}
          </div>
        </div>

        {editingThis && <form onSubmit={(event) => void saveEdit(event)} className="mt-4 grid gap-3 rounded-xl bg-neutral-canvas p-4 sm:grid-cols-2">
          {voucher.state === "EXPIRED" && <p className="m-0 rounded-lg bg-white px-3 py-2 text-sm text-text-secondary sm:col-span-2">Chọn ngày hết hạn mới để dùng lại mã {voucher.code}. Sau khi lưu, mã ở trạng thái “Chưa kích hoạt” cho đến khi bạn bấm “Kích hoạt”.</p>}
          {locked && <p className="m-0 text-xs text-text-muted sm:col-span-2">Mã đã được dùng trên đơn hàng, nên loại, giá trị, đơn tối thiểu, đối tượng và thời điểm bắt đầu không đổi được. Ngày hết hạn và giới hạn vẫn sửa được.</p>}
          <label className={LABEL}>Loại giảm<select disabled={locked} value={editingThis.discountType} onChange={(event) => setEditing({ ...editingThis, discountType: event.target.value })} className={INPUT}><option value="FIXED">Số tiền</option><option value="PERCENTAGE">Phần trăm</option></select></label>
          <label className={LABEL}>Giá trị giảm<input disabled={locked} required type="number" min="0" max={MAX_AMOUNT} step="1" value={editingThis.discountValue} onChange={(event) => setEditing({ ...editingThis, discountValue: event.target.value })} className={INPUT} /></label>
          <label className={LABEL}>Đơn tối thiểu (đ)<input disabled={locked} required type="number" min="0" max={MAX_AMOUNT} step="1" value={editingThis.minimumOrderAmount} onChange={(event) => setEditing({ ...editingThis, minimumOrderAmount: event.target.value })} className={INPUT} /></label>
          <label className={LABEL}>Bắt đầu (giờ Việt Nam)<input disabled={locked} required type="datetime-local" value={editingThis.activeFrom} onChange={(event) => setEditing({ ...editingThis, activeFrom: event.target.value })} className={INPUT} /></label>
          <label className={LABEL}>{voucher.state === "EXPIRED" ? "Ngày hết hạn mới" : "Ngày hết hạn"}<input required type="date" min={voucher.state === "EXPIRED" ? shopToday() : undefined} autoFocus={voucher.state === "EXPIRED"} value={editingThis.expiresOn} onChange={(event) => setEditing({ ...editingThis, expiresOn: event.target.value })} className={INPUT} /></label>
          <label className={LABEL}>Giới hạn tổng lượt<input type="number" min="1" step="1" autoFocus={voucher.state === "EXHAUSTED"} value={editingThis.maxRedemptions} onChange={(event) => setEditing({ ...editingThis, maxRedemptions: event.target.value })} placeholder="Để trống = không giới hạn" className={INPUT} /></label>
          <label className={LABEL}>Đối tượng<select disabled={locked} value={editingThis.audience} onChange={(event) => setEditing({ ...editingThis, audience: event.target.value })} className={INPUT}><option value="PUBLIC">Công khai</option><option value="ASSIGNED">Được gán</option></select></label>
          <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold text-text-primary">
            <input type="checkbox" checked={editingThis.oncePerCustomer} onChange={(event) => setEditing({ ...editingThis, oncePerCustomer: event.target.checked })} className="size-4 accent-[var(--color-primary)]" />
            Mỗi khách chỉ dùng 1 lần
          </label>
          <div className="flex gap-2 sm:col-span-2"><Button disabled={busy} className={PRIMARY}>{voucher.state === "EXPIRED" ? "Lưu ngày mới" : "Lưu"}</Button><Button type="button" onClick={() => setEditing(null)} className={SECONDARY}>Hủy</Button></div>
        </form>}

        {voucher.audience === "ASSIGNED" && canAssign && <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); const email = new FormData(event.currentTarget).get("email"); if (typeof email === "string" && email.trim()) void assign(voucher, email.trim()); }}>
          <input name="email" type="email" required placeholder="Email khách hàng" aria-label={`Gán ${voucher.code} cho email`} className={`${INPUT} min-w-0 flex-1`} />
          <Button disabled={busy} className={SECONDARY}>Gán</Button>
        </form>}
      </article>;
    })}</div>
  </div>;
}
