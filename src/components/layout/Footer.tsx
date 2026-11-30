import Link from "next/link";
import Container from "@/components/ui/Container";
import { POLICIES, POLICY_ORDER } from "@/features/policy/policies";
import { DELIVERY_AREA, DELIVERY_HOURS, SHOP_EMAIL } from "@/lib/shop";

/** Every link goes to a page that exists (decision record 2026-11-21 removed the dead ones). */
const SHOP_LINKS = [
  { label: "Trang chủ", href: "/" },
  { label: "Bộ sưu tập", href: "/shop" },
  { label: "Thiết kế bó hoa", href: "/custom" },
  { label: "Mã ưu đãi của tôi", href: "/account/vouchers" },
  { label: "Đơn hàng của tôi", href: "/account/orders" },
];

/**
 * Footer.
 * Mobile: everything stacks in one column.
 * Desktop: brand/address beside the shop links, plus a full-width bottom bar for the copyright
 *          line and the policy pages. The newsletter box was removed: nothing sent its emails.
 */
export default function Footer() {
  return (
    <footer className="bg-neutral-raised mt-16">
      <Container className="pt-[34px] md:pt-14 pb-[30px] md:pb-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.15fr_0.9fr_1fr] md:gap-10 lg:gap-16">
          <div>
            <p className="font-serif text-[28px] md:text-[30px] italic text-primary tracking-heading mb-4 m-0">
              FlowerPlus
            </p>
            <address className="not-italic font-sans text-body md:text-[14px] leading-[1.7] text-text-secondary">
              12 Đường Hoa Sữa, Phường Bến Nghé<br />
              Quận 1, TP. Hồ Chí Minh<br />
            </address>
          </div>

          <nav aria-label="Khám phá cửa hàng" className="hidden md:block">
            <p className="font-sans font-bold text-label tracking-[0.14em] text-text-muted mb-4 m-0">
              KHÁM PHÁ
            </p>
            <div className="flex flex-col gap-[10px]">
              {SHOP_LINKS.map(({ label, href }) => (
                <Link key={href} href={href} className="font-sans text-[14px] text-text-secondary no-underline hover:text-primary transition-colors">
                  {label}
                </Link>
              ))}
            </div>
          </nav>

          <div>
            <p className="font-sans font-bold text-label tracking-[0.14em] text-text-muted mb-4 m-0">LIÊN HỆ & GIAO HÀNG</p>
            <address className="not-italic font-sans text-[14px] leading-[1.8] text-text-secondary">
              <a href={`mailto:${SHOP_EMAIL}`} className="text-text-secondary underline hover:text-primary transition-colors">{SHOP_EMAIL}</a><br />
              Giao hàng {DELIVERY_AREA}<br />
              {DELIVERY_HOURS} hằng ngày
            </address>
          </div>
        </div>
      </Container>

      {/* Bottom bar: copyright and the policy pages */}
      <div className="border-t border-neutral-border">
        <Container className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
          <p className="font-sans text-[12px] text-text-muted m-0">
            © 2026 FlowerPlus. Thanh lịch từ thiên nhiên.
          </p>
          <nav aria-label="Chính sách" className="flex flex-wrap gap-x-5 gap-y-2">
            {POLICY_ORDER.map((slug) => (
              <Link key={slug} href={`/policies/${slug}`} className="font-sans text-[12px] text-text-secondary underline hover:text-primary transition-colors">
                {POLICIES[slug].title}
              </Link>
            ))}
          </nav>
        </Container>
      </div>
    </footer>
  );
}
