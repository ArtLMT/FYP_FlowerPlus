"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import Button from "@/components/ui/Button";
import type { StockShortagesState } from "@/features/admin/hooks/use-stock-shortages";
import { StockBadge } from "@/features/admin/OrderManager";
import { ChangeNote, loadWithPrevious } from "@/features/admin/sales-compare";
import { shortOrderId } from "@/features/admin/StockAlert";
import { useResource } from "@/lib/hooks/use-resource";
import type { SalesDay } from "@/lib/services/finance";
import { listManagementOrders, type OrderStatus, type OrderType } from "@/lib/services/orders";
import { addDays, formatCalendarDate, formatVND, shopToday } from "@/lib/utils";

/** How many waiting Orders the list shows; the count card opens the full list. */
const NEXT_ORDERS = 5;
const SALES_DAYS = 7;
const CARD = "rounded-2xl border border-neutral-border bg-white p-4 shadow-sm sm:p-5";

/** The waiting Orders whose delivery wish is nearest, and the totals behind the count cards. */
async function loadQueue() {
  const [waiting, customRequests] = await Promise.all([
    listManagementOrders({ page: 0, size: NEXT_ORDERS, status: "AWAITING_CONFIRMATION", sort: "deliveryWish" }),
    listManagementOrders({ page: 0, size: 1, status: "REQUESTED", type: "CUSTOM" }),
  ]);
  return { waiting: waiting.totalElements, nextOrders: waiting.content, customRequests: customRequests.totalElements };
}

function CountCard({ label, hint, count, onOpen }: { label: string; hint: string; count: number | undefined; onOpen: () => void }) {
  const urgent = count !== undefined && count > 0;
  return <Button type="button" onClick={onOpen} className={`flex min-h-32 flex-col justify-between gap-3 rounded-xl border-[1.5px] bg-white p-4 text-left shadow-sm transition-colors hover:border-primary-deep ${urgent ? "border-primary-deep" : "border-neutral-border"}`}>
    <span className="font-sans text-sm font-bold text-text-primary">{label}</span>
    <span className={`font-serif text-4xl font-semibold ${urgent ? "text-primary-deep" : "text-text-secondary"}`}>{count ?? "—"}</span>
    <span className="font-sans text-xs text-text-secondary">{hint}</span>
  </Button>;
}

function NextOrders({ queue, stock, onOpenOrder, onOpenAll }: {
  queue: Awaited<ReturnType<typeof loadQueue>> | undefined;
  stock: StockShortagesState;
  onOpenOrder: (orderId: string) => void;
  onOpenAll: () => void;
}) {
  return <section className={CARD} aria-labelledby="overview-next">
    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
      <h2 id="overview-next" className="font-serif text-xl text-text-primary">Đơn chờ xác nhận, gần giờ giao nhất</h2>
      {queue && queue.waiting > 0 && <Button type="button" onClick={onOpenAll} className="text-sm font-semibold text-primary-deep underline">Xem tất cả {queue.waiting} đơn</Button>}
    </div>
    <p className="mb-3 text-xs text-text-secondary">Xếp theo thời gian khách mong muốn nhận hoa.</p>
    {!queue ? <p className="py-6 text-sm text-text-muted">Đang tải…</p>
      : queue.nextOrders.length === 0 ? <p className="py-6 text-sm text-text-secondary">Không có đơn nào đang chờ xác nhận.</p>
        : <ul className="divide-y divide-neutral-border">
          {queue.nextOrders.map((order) => <li key={order.id}>
            <Button type="button" onClick={() => onOpenOrder(order.id)}
              className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-2 py-3 text-left hover:bg-neutral-canvas">
              <span className="min-w-0 flex-1 basis-56">
                <span className="block text-sm font-bold text-text-primary">
                  {shortOrderId(order.id)} · {order.recipientName}
                  {order.type === "CUSTOM" && <span className="ml-2 rounded-full bg-tertiary px-2 py-0.5 text-xs font-bold text-primary-deep">Thiết kế</span>}
                </span>
                <span className="block text-xs text-text-secondary">{order.deliveryWishText ?? "Khách không chọn giờ giao"}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-text-primary">{formatVND(order.total)}</span>
              <StockBadge stock={stock.stockByOrder.get(order.id)} />
            </Button>
          </li>)}
        </ul>}
  </section>;
}

function SalesTooltip({ active, payload }: { active?: boolean; payload?: { payload: SalesDay }[] }) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return <div className="rounded-lg border border-neutral-border bg-white px-3 py-2 text-sm shadow-md">
    <p className="font-semibold text-text-primary">{formatCalendarDate(day.date)}</p>
    <p className="text-text-secondary">Doanh thu: <span className="font-semibold text-text-primary">{formatVND(day.revenue)}</span></p>
  </div>;
}

/** Admin only (the report is refused for Staff): the last seven days against the seven before. */
function SalesSnapshot({ onOpenFinance }: { onOpenFinance: () => void }) {
  const today = shopToday();
  const from = addDays(today, -(SALES_DAYS - 1));
  const sales = useResource(() => loadWithPrevious(from, today), `overview-sales:${from}`);
  const t = sales.data?.current.totals;
  const before = sales.data?.previous?.totals;

  return <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="overview-sales">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="overview-sales" className="font-serif text-xl text-text-primary">Bán hàng {SALES_DAYS} ngày qua</h2>
      <Button type="button" onClick={onOpenFinance} className="text-sm font-semibold text-primary-deep underline">Xem báo cáo</Button>
    </div>
    {sales.error && !t ? <p role="alert" className="text-sm text-red-800">
      {sales.error.message}{" "}<Button type="button" onClick={sales.reload} className="font-semibold underline">Thử lại</Button>
    </p> : !t ? <p className="text-sm text-text-muted">Đang tải…</p> : <>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-bold text-text-primary">Doanh thu</span>
          <span className="font-serif text-2xl font-semibold text-text-primary">{formatVND(t.revenue)}</span>
          <ChangeNote now={t.revenue} before={before?.revenue} days={SALES_DAYS} upIsGood />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm font-bold text-text-primary">Lợi nhuận</span>
          <span className={`font-serif text-2xl font-semibold ${t.profit < 0 ? "text-red-800" : "text-text-primary"}`}>{formatVND(t.profit)}</span>
          <ChangeNote now={t.profit} before={before?.profit} days={SALES_DAYS} upIsGood />
        </div>
      </div>
      <p className="text-xs text-text-muted">Chỉ tính đơn đã hoàn thành; nguyên liệu của đơn hủy sau chuẩn bị hoặc giao thất bại không được trừ. Không phải lợi nhuận thực.</p>
      <div className="h-24 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sales.data?.current.byDay} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis dataKey="date" tickFormatter={(iso: string) => formatCalendarDate(iso).slice(0, 5)} tick={{ fill: "#875A51", fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
            <Tooltip content={<SalesTooltip />} cursor={{ fill: "#F9EEE9" }} />
            <Bar dataKey="revenue" fill="#2a78d6" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-text-secondary">Doanh thu từng ngày · {t.completedOrders} đơn hoàn thành trong {SALES_DAYS} ngày.</p>
    </>}
  </section>;
}

/**
 * The first admin section (U7; extended in decision record 2026-11-22): what staff must act on, each
 * count opening its section; the next waiting Orders by delivery wish; and, for Admin, the week's sales.
 * The shell's stock alert above it gives the detail of any shortage.
 */
export default function AdminOverview({ stock, isAdmin, onOpenOrders, onOpenOrder, onOpenInventory, onOpenFinance }: {
  stock: StockShortagesState;
  isAdmin: boolean;
  onOpenOrders: (filter: { status: OrderStatus; type?: OrderType }) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenInventory: () => void;
  onOpenFinance: () => void;
}) {
  const queue = useResource(loadQueue, "overview-queue");

  return <div className="space-y-4">
    {queue.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
      {queue.error.message}{" "}
      <Button type="button" onClick={queue.reload} className="font-semibold underline">Thử lại</Button>
    </p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <CountCard
        label="Đơn chờ xác nhận"
        hint="Mở danh sách đơn cần xác nhận"
        count={queue.data?.waiting}
        onOpen={() => onOpenOrders({ status: "AWAITING_CONFIRMATION" })}
      />
      <CountCard
        label="Yêu cầu thiết kế chờ xử lý"
        hint="Cần duyệt hoặc đề xuất thay đổi"
        count={queue.data?.customRequests}
        onOpen={() => onOpenOrders({ status: "REQUESTED", type: "CUSTOM" })}
      />
      <CountCard
        label="Nguyên liệu đang thiếu"
        hint="Không đủ cho đơn đang chờ"
        count={stock.data?.shortMaterials.length}
        onOpen={onOpenInventory}
      />
      <CountCard
        label="Nguyên liệu sắp thiếu"
        hint="Đủ hôm nay, thiếu vào ngày mai"
        count={stock.data?.atRiskMaterials.length}
        onOpen={onOpenInventory}
      />
    </div>
    <div className={`grid items-start gap-4 ${isAdmin ? "xl:grid-cols-[minmax(0,1fr)_400px]" : ""}`}>
      <NextOrders queue={queue.data} stock={stock} onOpenOrder={onOpenOrder}
        onOpenAll={() => onOpenOrders({ status: "AWAITING_CONFIRMATION" })} />
      {isAdmin && <SalesSnapshot onOpenFinance={onOpenFinance} />}
    </div>
  </div>;
}
