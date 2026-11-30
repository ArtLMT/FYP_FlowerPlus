"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { asApiError } from "@/lib/api";
import { useResource } from "@/lib/hooks/use-resource";
import { getCurrentUser, updateMyPhone } from "@/lib/services/auth";

/**
 * The shop calls the buyer, not a gift's recipient, to confirm every new order (plan 29 Nov 2026,
 * section 0), so checkout and custom requests need the buyer's own phone. Shown only while the account
 * has none; the server refuses the order without it (field `buyerPhone`). The recipient's phone on the
 * address is never used instead.
 */
export default function BuyerPhoneNotice({ className = "" }: { className?: string }) {
  const me = useResource(getCurrentUser, "buyer-phone");
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^0[0-9]{9}$/.test(draft);

  if (!me.data || me.data.phone) return null;

  async function save() {
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await updateMyPhone(draft);
      me.setData(() => saved);
    } catch (cause) {
      setError(asApiError(cause).message);
    } finally {
      setSaving(false);
    }
  }

  return <section aria-label="Số điện thoại người đặt" className={`rounded-xl border border-amber-300 bg-amber-50 p-4 font-sans text-sm text-amber-950 ${className}`}>
    <p className="m-0 font-bold">Thêm số điện thoại của bạn (người đặt)</p>
    <p className="mb-2 mt-1">Cửa hàng gọi người đặt để xác nhận đơn trước khi chuẩn bị. Số người nhận trên địa chỉ không thay thế được số này.</p>
    <div className="flex flex-col gap-2 sm:flex-row">
      <input value={draft} onChange={(event) => setDraft(event.target.value.trim())} inputMode="tel" maxLength={10} placeholder="0xxxxxxxxx" aria-label="Số điện thoại người đặt" className="min-h-11 flex-1 rounded-lg border border-neutral-border bg-white px-3 text-sm outline-none focus:border-primary" />
      <Button type="button" disabled={saving || !valid} onClick={() => void save()} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu…" : "Lưu số"}</Button>
    </div>
    {draft !== "" && !valid && <p className="mb-0 mt-1 text-xs">Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.</p>}
    {error && <p role="alert" className="mb-0 mt-1 text-xs text-red-800">{error}</p>}
  </section>;
}
