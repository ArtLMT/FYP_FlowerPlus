"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import AddressLookup from "@/features/admin/AddressLookup";
import AdminDrawer from "@/features/admin/AdminDrawer";
import AdminOverview from "@/features/admin/AdminOverview";
import ArrangementTypeManager from "@/features/admin/ArrangementTypeManager";
import AssistantPanel from "@/features/admin/AssistantPanel";
import CategoryManager from "@/features/admin/CategoryManager";
import FinanceReport from "@/features/admin/FinanceReport";
import InventoryManager from "@/features/admin/InventoryManager";
import MaterialManager from "@/features/admin/MaterialManager";
import OrderManager from "@/features/admin/OrderManager";
import ProductManager from "@/features/admin/ProductManager";
import SaleManager from "@/features/admin/SaleManager";
import VoucherManager from "@/features/admin/VoucherManager";
import StaffManager from "@/features/admin/StaffManager";
import CustomerPenaltyManager from "@/features/admin/CustomerPenaltyManager";
import StockAlert from "@/features/admin/StockAlert";
import { useSessionRestore } from "@/features/admin/hooks/use-session-restore";
import { useStockShortages } from "@/features/admin/hooks/use-stock-shortages";
import TransactionLedger from "@/features/admin/TransactionLedger";
import {
  allowedDomainsFor,
  defaultDomain,
  DOMAIN_DESCRIPTIONS,
  DOMAIN_ICONS,
  DOMAIN_NAMES,
  NAV_GROUPS,
  ROLE_LABELS,
  type AdminDomain,
} from "@/features/admin/domains";
import type { AccountUser } from "@/lib/services/auth";
import type { OrderStatus, OrderType } from "@/lib/services/orders";

/**
 * Admin page shell and section switcher.
 *
 * UI map:
 * - The desktop sidebar and the mobile menu button are in this file; the menu is `AdminDrawer.tsx`.
 * - The page title/description header is in this file.
 * - The stock alert under the header shows on every section: `src/features/admin/StockAlert.tsx`.
 * - The "Trợ lý" launcher and floating chat window: `src/features/admin/AssistantPanel.tsx`.
 * - Each workspace body lives in its matching `src/features/admin/*Manager.tsx` component.
 */
export default function AdminDashboard({
  user,
  initialError,
}: {
  user: AccountUser | null;
  initialError: string;
}) {
  const restoringSession = useSessionRestore(user !== null);
  const allowedDomains = allowedDomainsFor(user);
  // The section and the open Order live in the URL (/admin?section=orders&order=…), so a refresh keeps
  // the place, Back/Forward move between sections, and an Order link can be shared.
  // A section the account may not open, or a mistyped one, falls back to the default section.
  const searchParams = useSearchParams();
  const requested = searchParams.get("section");
  const domain = allowedDomains.find((item) => item === requested) ?? defaultDomain(user);
  const openOrderId = domain === "orders" ? searchParams.get("order") : null;
  const stock = useStockShortages(allowedDomains.length > 0);
  // One-off context from a jump link (receive stock, a filtered list, one material's batches).
  // A new object each time, so asking to receive the same material twice still acts.
  const [receive, setReceive] = useState<{ materialId: string } | null>(null);
  const [orderFilter, setOrderFilter] = useState<{ status?: OrderStatus; type?: OrderType } | undefined>(undefined);
  const [batchMaterialId, setBatchMaterialId] = useState<string | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);

  /** Drops jump-link context, so it is not applied again when a section opens later. */
  function clearJump() {
    setReceive(null);
    setOrderFilter(undefined);
    setBatchMaterialId(undefined);
  }

  // Back/Forward reopen a section from its URL alone, without a jump link's context.
  useEffect(() => {
    const onPopState = () => {
      setReceive(null);
      setOrderFilter(undefined);
      setBatchMaterialId(undefined);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  /** Adds a browser history entry for a section, and for an Order when one is open. */
  function pushPlace(next: AdminDomain, orderId?: string | null) {
    const query = new URLSearchParams({ section: next });
    if (orderId) query.set("order", orderId);
    window.history.pushState(null, "", `?${query}`);
  }

  /** Opens a section with nothing carried over from where the last link pointed. */
  function openSection(next: AdminDomain) {
    clearJump();
    setMenuOpen(false);
    pushPlace(next);
  }

  function showOrder(orderId: string) {
    clearJump();
    setMenuOpen(false);
    pushPlace("orders", orderId);
  }

  function showOrders(filter: { status: OrderStatus; type?: OrderType }) {
    openSection("orders");
    setOrderFilter(filter);
  }

  function receiveStock(materialId: string) {
    openSection("inventory");
    setReceive({ materialId });
  }

  function showBatches(materialId: string) {
    openSection("inventory");
    setBatchMaterialId(materialId);
  }

  const navItem = (item: AdminDomain) => {
    const badge = item === "inventory" && stock.shortCount > 0 ? stock.shortCount : 0;
    return <Button
      key={item}
      type="button"
      aria-current={domain === item ? "page" : undefined}
      aria-label={badge ? `${DOMAIN_NAMES[item]}, ${badge} nguyên liệu đang thiếu` : undefined}
      onClick={() => openSection(item)}
      className={`flex min-h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors ${domain === item ? "bg-primary text-white shadow-sm" : "text-text-secondary hover:bg-neutral-surface hover:text-primary-deep"}`}
    >
      <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-[20px]">{DOMAIN_ICONS[item]}</span>
      <span className="flex-1">{DOMAIN_NAMES[item]}</span>
      {badge > 0 && <span aria-hidden="true" className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-red-700 px-1.5 text-xs font-extrabold text-white">{badge}</span>}
    </Button>;
  };

  // Labelled groups (decision record 2026-11-22); a group the account has no section in is left out.
  const navContent = NAV_GROUPS.map((group) => {
    const items = group.domains.filter((item) => allowedDomains.includes(item));
    if (items.length === 0) return null;
    return <div key={group.label ?? "home"} role="group" aria-label={group.label ?? undefined} className="flex flex-col gap-0.5">
      {group.label && <p aria-hidden="true" className="mb-1 mt-4 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">{group.label}</p>}
      {items.map(navItem)}
    </div>;
  });

  return <main className="min-h-screen w-full min-w-0 max-w-full overflow-x-clip bg-neutral-canvas lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
    {/* Desktop navigation sidebar. On small screens the same list opens from the menu button below. */}
    {/* Sticky, so the menu stays in view on long pages. */}
    <aside className="hidden border-r border-neutral-border bg-white px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto">
      <div className="mb-4 flex items-center gap-3 px-2">
        <span className="grid size-10 place-items-center rounded-2xl bg-primary text-xl text-white">✿</span>
        <div><p className="text-sm font-extrabold tracking-[0.12em] text-primary-deep">FLOWERPLUS</p><p className="mt-0.5 text-xs text-text-muted">Khu vực quản trị</p></div>
      </div>
      <nav aria-label="Các khu vực quản trị" className="flex flex-col">{navContent}</nav>
      <div className="mt-6 rounded-2xl bg-neutral-canvas p-3.5 lg:mt-auto">
        <p className="truncate text-sm font-semibold text-text-primary">{user?.fullName || user?.username || "Chưa đăng nhập"}</p>
        <p className="mt-1 text-xs text-text-muted">{user ? ROLE_LABELS[user.role] : "Tài khoản FlowerPlus"}</p>
      </div>
    </aside>

    {/* Bottom padding keeps the last row clear of the fixed "Trợ lý" button. */}
    <div className="min-w-0 px-4 pb-24 pt-4 sm:px-7 sm:pt-6 lg:px-8 lg:pt-7 xl:px-10">
      {/* Shared heading for whichever Admin workspace is currently selected. */}
      <header className="mx-auto mb-5 max-w-[1500px]">
        {/*<div className="flex items-center justify-between border-b border-neutral-border pb-4 lg:pb-5">*/}
        {/*  <div className="flex items-center gap-2 lg:hidden"><span className="grid size-8 place-items-center rounded-xl bg-primary text-white">✿</span><span className="text-xs font-extrabold tracking-[0.1em] text-primary-deep">FLOWERPLUS</span></div>*/}
        {/*  <p className="hidden text-sm text-text-muted lg:block">Admin / <span className="font-semibold text-text-secondary">{DOMAIN_NAMES[domain]}</span></p>*/}
        {/*  {user && <span className="rounded-full border border-neutral-border bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">{user.role}</span>}*/}
        {/*</div>*/}
        {allowedDomains.length > 0 && <Button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl border-[1.5px] border-neutral-border bg-white px-3.5 text-left text-sm font-bold text-text-primary shadow-sm lg:hidden"
        >
          <span className="material-symbols-outlined text-primary-deep" aria-hidden="true">menu</span>
          <span className="flex-1">Menu quản trị</span>
          {stock.shortCount > 0 && <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-red-700 px-1.5 text-xs font-extrabold text-white">{stock.shortCount}<span className="sr-only"> nguyên liệu đang thiếu</span></span>}
        </Button>}
        {menuOpen && <AdminDrawer onClose={() => setMenuOpen(false)}>{navContent}</AdminDrawer>}
        <div className="min-w-0 pt-5 lg:pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary-deep">FlowerPlus · Quản trị</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-text-primary sm:text-4xl">{DOMAIN_NAMES[domain]}</h1>
          <p className="mt-1.5 text-sm text-text-secondary">{user?.fullName ? `Xin chào, ${user.fullName}. ` : ""}{DOMAIN_DESCRIPTIONS[domain]}</p>
        </div>
      </header>
      {/* "Trợ lý": a fixed launcher bottom-right and a floating chat window that stays open across sections. */}
      {user && allowedDomains.length > 0 && <AssistantPanel isAdmin={user.role === "ADMIN"} />}

      {/* Selected workspace content. Add or move Admin sections in this switch. */}
      <div className="mx-auto min-w-0 max-w-[1500px]">
        {user && allowedDomains.length > 0 && <div className="mb-5"><StockAlert stock={stock} onReceive={receiveStock} onOpenOrder={showOrder} /></div>}
        {!user && !restoringSession && <section className="rounded-2xl border border-neutral-border bg-white p-4 shadow-sm sm:p-6"><p className="text-text-secondary">{initialError || "Không thể tải tài khoản của bạn."} <a className="font-semibold text-primary-deep underline" href="/login?next=/admin">Đăng nhập</a></p></section>}
        {user && allowedDomains.length === 0 && <section className="rounded-2xl border border-neutral-border bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl text-text-primary">Không có quyền truy cập</h2><p className="mt-2 text-text-secondary">Trang này dành cho tài khoản Nhân viên và Quản trị viên.</p></section>}
        {user && allowedDomains.length > 0 && domain === "overview" && <AdminOverview stock={stock} isAdmin={user.role === "ADMIN"} onOpenOrders={showOrders} onOpenOrder={showOrder} onOpenInventory={() => openSection("inventory")} onOpenFinance={() => openSection("finance")} />}
        {user && allowedDomains.length > 0 && domain === "products" && <ProductManager />}
        {user && allowedDomains.length > 0 && domain === "sales" && <SaleManager />}
        {user && allowedDomains.length > 0 && domain === "vouchers" && <VoucherManager />}
        {user && allowedDomains.length > 0 && domain === "categories" && <CategoryManager />}
        {user && allowedDomains.length > 0 && domain === "arrangementTypes" && <ArrangementTypeManager />}
        {user && allowedDomains.length > 0 && domain === "orders" && <OrderManager stockByOrder={stock.stockByOrder} selectedId={openOrderId} onSelect={(orderId) => pushPlace("orders", orderId)} initialFilter={orderFilter} onStockChanged={stock.reload} viewerId={user.id} isAdmin={user.role === "ADMIN"} />}
        {user && allowedDomains.length > 0 && domain === "materials" && <MaterialManager />}
        {user && allowedDomains.length > 0 && domain === "inventory" && <InventoryManager key={batchMaterialId} receiveRequest={receive} initialMaterialId={batchMaterialId} onStockChanged={stock.reload} />}
        {user && allowedDomains.length > 0 && domain === "transactions" && <TransactionLedger onOpenOrder={showOrder} onOpenBatches={showBatches} />}
        {user && user.role === "ADMIN" && domain === "finance" && <FinanceReport />}
        {user && user.role === "ADMIN" && domain === "users" && <StaffManager />}
        {user && user.role === "ADMIN" && domain === "customers" && <CustomerPenaltyManager />}
        {user && user.role === "ADMIN" && domain === "addresses" && <AddressLookup />}
      </div>
    </div>
  </main>;
}
