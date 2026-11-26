"use client";
import { useState } from "react";
import { useAccount } from "@/features/account/account-context";
import { useResource } from "@/lib/hooks/use-resource";
import { getMyPenalties } from "@/lib/services/penalties";
import PenaltyHistory from "./PenaltyHistory";

export default function PenaltyCard() {
  const user = useAccount();
  const [page, setPage] = useState(0);
  const [reviewPage, setReviewPage] = useState(0);
  const resource = useResource(() => getMyPenalties(page, reviewPage), user.role === "CUSTOMER" ? `penalties:${user.id}:${page}:${reviewPage}` : null);
  if (user.role !== "CUSTOMER") return null;
  if (resource.error) return <p role="alert" className="my-4 text-sm text-red-700">Không thể tải điểm phạt. <button className="underline" onClick={resource.reload}>Thử lại</button></p>;
  const standing = resource.data;
  if (!standing || (standing.activePoints === 0 && standing.status !== "SUSPENDED")) return null;
  return <section aria-label="Điểm phạt và trạng thái tài khoản" className="my-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
    <h2 className="mb-3 font-serif text-2xl">Điểm phạt và trạng thái tài khoản</h2>
    <PenaltyHistory standing={standing} loading={resource.loading} onPage={setPage} onReviewPage={setReviewPage} />
  </section>;
}
