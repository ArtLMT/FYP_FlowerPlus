import Container from "@/components/ui/Container";

/** Only promises the system actually keeps (decision record 2026-11-21): see the order and delivery policies. */
const TRUST_ITEMS = [
  { icon: "schedule", title: "Làm theo đơn", body: "Hoa được làm sau khi cửa hàng xác nhận" },
  { icon: "local_shipping", title: "Giao qua GHN", body: "Theo dõi đơn đến tận tay người nhận" },
  { icon: "payments", title: "Thanh toán khi nhận", body: "Phí giao hiện trước khi bạn đặt" },
  { icon: "palette", title: "Tự thiết kế", body: "Chọn hoa, màu và số lượng theo ý bạn" },
] as const;

/**
 * TrustStrip — a thin row of service promises right under the banners, as marketplaces show them
 * near the top. Phones: 2×2. Wide screens: one row of four.
 */
export default function TrustStrip() {
  return (
    <section aria-label="Vì sao chọn FlowerPlus" className="pt-3 md:pt-4">
      <Container>
        <ul className="m-0 grid list-none grid-cols-2 gap-2 rounded-2xl border border-neutral-border bg-neutral-surface p-3 md:grid-cols-4 md:gap-4 md:px-6 md:py-4">
          {TRUST_ITEMS.map(({ icon, title, body }) => (
            <li key={title} className="flex items-center gap-2.5">
              <span className="material-symbols-outlined flex-none text-primary" aria-hidden="true">{icon}</span>
              <span className="min-w-0">
                <span className="block font-sans text-body-sm font-bold leading-tight text-text-primary">{title}</span>
                <span className="hidden font-sans text-[12px] leading-snug text-text-muted md:block">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
