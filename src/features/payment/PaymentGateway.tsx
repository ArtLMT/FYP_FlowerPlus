"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { AccountGate } from "@/features/account/account-context";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useResource } from "@/lib/hooks/use-resource";
import { getMyOrder, type CustomerOrder } from "@/lib/services/orders";
import { reportPaymentResult, startPaymentAttempt } from "@/lib/services/payments";
import { formatShopDateTime, formatVND } from "@/lib/utils";
import RefundPolicyNote from "@/features/payment/RefundPolicyNote";

/**
 * The simulated gateway — /payment/[orderId]. The attempt always comes from the start endpoint
 * (it returns the open one on a refresh), never from an id made up here. The two buttons stand in for
 * the gateway's answer; the server alone decides whether a success still counts.
 */
export default function PaymentGateway({ orderId }: { orderId: string }) {
  return (
    <AccountGate>
      <div className="min-h-dvh bg-neutral-canvas">
        <Header />
        <main className="mx-auto w-full max-w-[560px] px-5 py-8">
          <GatewayView orderId={orderId} />
        </main>
      </div>
    </AccountGate>
  );
}

function GatewayView({ orderId }: { orderId: string }) {
  const router = useRouter();
  const attempt = useResource(() => startPaymentAttempt(orderId), orderId);
  const order = useResource(() => getMyOrder(orderId), orderId);
  const action = useAsyncAction();
  const [refused, setRefused] = useState<string | null>(null);
  const orderHref = `/account/orders/${orderId}`;
  const current = attempt.data;
  const dueAtMs = current?.dueAt ? new Date(current.dueAt).getTime() : null;
  const now = useNow(dueAtMs);
  // Expiry is decided on the exact deadline, not on the rounded display: 800 ms left is not expired.
  // The server still decides whether a payment is accepted (BR-PAY-07).
  const msLeft = dueAtMs === null ? null : dueAtMs - now;
  const expired = msLeft !== null && msLeft <= 0;
  const secondsLeft = msLeft === null ? null : Math.max(0, Math.ceil(msLeft / 1000));

  if (attempt.error?.code === "PAYMENT_NOT_ACCEPTED" || refused) {
    return <Closed message={refused ?? attempt.error?.message ?? "Đơn hàng không còn chờ thanh toán."} href={orderHref} />;
  }
  if (attempt.error) {
    return (
      <div role="alert" className="py-10 text-center font-sans text-body text-primary">
        {attempt.error.message}{" "}
        {attempt.error.code === "ORDER_NOT_FOUND"
          ? <Link href="/account/orders" className="font-bold underline">Về danh sách đơn</Link>
          : <Button onClick={attempt.reload} className="font-bold underline">Thử lại</Button>}
      </div>
    );
  }
  if (!current) return <SkeletonRows label="Đang mở cổng thanh toán..." />;

  /** A success leaves for the order; a failure stays here so the customer can retry. */
  function report(result: "SUCCESS" | "FAILURE") {
    if (!current) return;
    void action.run(
      async () => {
        const next = await reportPaymentResult(current.attemptId, result);
        if (next.status === "SUCCESS") router.push(orderHref);
        else attempt.setData(() => next);
      },
      (failure) => { if (failure.code === "PAYMENT_NOT_ACCEPTED") setRefused(failure.message); },
    );
  }

  /** A failed attempt cannot succeed; the start endpoint opens a new one. */
  function retry() {
    void action.run(
      async () => {
        const next = await startPaymentAttempt(orderId);
        attempt.setData(() => next);
      },
      (failure) => { if (failure.code === "PAYMENT_NOT_ACCEPTED") setRefused(failure.message); },
    );
  }

  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-6">
      <h1 className="m-0 font-serif text-[28px] font-medium leading-tight text-primary">Thanh toán đơn hàng</h1>
      <p className="mb-0 mt-2 font-sans text-body-sm text-text-muted">
        Thanh toán mô phỏng: không trừ tiền thật, không kết nối ngân hàng.
      </p>

      <dl className="m-0 mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 font-sans text-[16px] text-text-secondary">
        <dt>Mã đơn</dt><dd className="m-0 text-right font-bold text-text-primary">#{current.orderCode}</dd>
        <dt>Số tiền</dt><dd className="m-0 text-right font-serif text-[24px] font-semibold text-primary-deep">{formatVND(current.amount)}</dd>
        {current.dueAt && <>
          <dt>Hạn thanh toán</dt>
          <dd className="m-0 text-right">{formatShopDateTime(current.dueAt)}</dd>
          <dt>Còn lại</dt>
          <dd className={`m-0 text-right font-bold ${expired ? "text-red-700" : "text-text-primary"}`}>
            {secondsLeft === null ? "…" : expired ? "Đã hết hạn" : formatRemaining(secondsLeft)}
          </dd>
        </>}
      </dl>

      {current.status === "PENDING" && !expired && <PaymentQr />}

      {order.data && <Invoice order={order.data} />}

      {current.status !== "SUCCESS" && <RefundPolicyNote className="mt-5" />}

      {current.status === "FAILED" ? (
        <div className="mt-6">
          <p role="status" className="m-0 rounded-lg bg-red-50 px-4 py-3 font-sans text-body-sm text-red-800">
            Thanh toán thất bại. Đơn hàng vẫn đang chờ thanh toán, bạn có thể thử lại trước hạn.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="button" disabled={action.busy || expired} onClick={retry} className="min-h-11 rounded-full bg-primary px-6 font-sans text-body-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
              {action.busy ? "Đang mở…" : "Thử lại"}
            </Button>
            <Link href={orderHref} className="inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-border bg-white px-6 font-sans text-body-sm font-bold text-text-secondary">Xem đơn hàng</Link>
          </div>
        </div>
      ) : current.status === "SUCCESS" ? (
        <p className="mb-0 mt-6 font-sans text-body">Đơn hàng đã được thanh toán. <Link href={orderHref} className="font-bold text-primary underline">Xem đơn hàng</Link></p>
      ) : (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button type="button" disabled={action.busy || expired} onClick={() => report("SUCCESS")} className="min-h-11 flex-1 rounded-full bg-primary px-6 font-sans text-body-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
            Thanh toán thành công
          </Button>
          <Button type="button" disabled={action.busy || expired} onClick={() => report("FAILURE")} className="min-h-11 flex-1 rounded-full border-[1.5px] border-red-200 bg-white px-6 font-sans text-body-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
            Thanh toán thất bại
          </Button>
        </div>
      )}

      {expired && current.status !== "SUCCESS" && (
        <p role="status" className="mb-0 mt-4 font-sans text-body-sm text-red-800">
          {order.data?.type === "CUSTOM"
            ? "Đã quá hạn thanh toán. Đơn hàng sẽ được hủy tự động."
            : <>Đã quá hạn thanh toán. Trong ít phút, đơn được hủy và sản phẩm còn bán được đưa lại vào giỏ hàng (mỗi sản phẩm tối đa 99) để bạn đặt lại; lịch sử đơn ghi rõ sản phẩm nào không được đưa lại. <Link href="/cart" className="font-bold underline">Đến giỏ hàng</Link></>}
        </p>
      )}
      {action.error && <p role="alert" className="mb-0 mt-4 rounded-lg bg-red-50 px-4 py-3 font-sans text-body-sm text-red-800">{action.error}</p>}
    </section>
  );
}

/** What the customer is paying for: the order's lines and how the total is reached. */
function Invoice({ order }: { order: CustomerOrder }) {
  const subtotal = order.lines.length > 0
    ? order.lines.reduce((sum, line) => sum + line.lineTotal, 0)
    : order.total - order.shippingFee;
  return (
    <details open className="mt-5 rounded-lg border border-neutral-border bg-white px-4 py-3 font-sans text-body-sm text-text-secondary">
      <summary className="cursor-pointer font-bold text-text-primary">Chi tiết thanh toán</summary>
      <ul className="m-0 mt-3 list-none p-0">
        {order.lines.map((line, index) => (
          <li key={line.productId ?? index} className="flex justify-between gap-3 border-b border-neutral-border py-2 last:border-b-0">
            <span>{line.productName} <span className="text-text-muted">× {line.quantity}</span></span>
            <span className="shrink-0 text-text-primary">{formatVND(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-col gap-1 border-t border-neutral-border pt-2">
        <Row label="Tạm tính" value={formatVND(subtotal)} />
        <Row label="Phí giao hàng" value={order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)} />
        {order.voucherCode && <Row label={`Voucher ${order.voucherCode}`} value={`−${formatVND(order.voucherDiscountAmount ?? 0)}`} />}
        <div className="flex justify-between font-bold text-text-primary"><span>Tổng cộng</span><span>{formatVND(order.total)}</span></div>
      </div>
    </details>
  );
}

/**
 * Points at this same gateway page, so a phone that scans it opens the simulator (signed in as the
 * same customer). No bank account is encoded: scanning never moves real money.
 */
const noSubscribe = () => () => {};

function PaymentQr() {
  const url = useSyncExternalStore(noSubscribe, () => window.location.href, () => null);
  return (
    <div className="mt-5 flex flex-col items-center gap-2 rounded-lg border border-neutral-border bg-white p-4">
      {url ? <QRCodeSVG value={url} size={176} marginSize={2} title="Mã QR thanh toán" /> : <div className="h-[176px] w-[176px]" />}
      <p className="m-0 text-center font-sans text-body-sm text-text-muted">
        Mã QR mô phỏng: quét bằng điện thoại để mở trang thanh toán này. Mã không chứa tài khoản ngân hàng nào.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-3"><span>{label}</span><span>{value}</span></div>;
}

/** Shown when the server says the order can no longer be paid (paid, cancelled or past its deadline). */
function Closed({ message, href }: { message: string; href: string }) {
  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-6 text-center">
      <h1 className="m-0 font-serif text-[26px] font-medium text-primary">Không thể thanh toán</h1>
      <p className="mb-0 mt-3 font-sans text-body text-text-secondary">{message}</p>
      <div className="mt-5 flex justify-center gap-6">
        <Link href={href} className="font-sans text-body-sm font-bold tracking-button text-primary underline">XEM ĐƠN HÀNG</Link>
        <Link href="/cart" className="font-sans text-body-sm font-bold tracking-button text-primary underline">GIỎ HÀNG</Link>
      </div>
    </section>
  );
}

/**
 * The current time in milliseconds while a deadline is set: refreshed every second for the display,
 * and once more exactly at the deadline so the page turns to expired without waiting for the next tick.
 */
function useNow(deadlineMs: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadlineMs === null) return;
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    const atDeadline = window.setTimeout(tick, Math.max(0, deadlineMs - Date.now()) + 1);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(atDeadline);
    };
  }, [deadlineMs]);
  return now;
}

function formatRemaining(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${minutes} phút`;
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
