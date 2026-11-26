import Link from "next/link";
import ProductImage from "@/components/ui/ProductImage";
import { getSaleItems } from "@/lib/services/products";
import { formatVND } from "@/lib/utils";
import Container from "@/components/ui/Container";

/**
 * SaleSection — responsive.
 *
 * Mobile: full-width banner, then a horizontal scroll strip of vertical cards.
 * Desktop: 2-column split — banner (1.15fr) beside a grid of horizontal
 *          cards (image left, info right). The mobile strip and the desktop
 *          grid use different card markup, so they're toggled, not reflowed.
 */
export default async function SaleSection() {
  const items = await getSaleItems();
  if (items.length === 0) return null;

  return (
    <section className="pt-[26px] md:pt-16">
      <Container>
        {/* Heading row */}
        <div className="flex items-baseline justify-between mb-[14px] md:mb-6">
          <h2 className="font-serif font-medium text-heading-md md:text-[36px] m-0">
            Đang giảm giá
          </h2>
          <Link
            href="/shop"
            className="font-sans font-bold text-label md:text-[13px] tracking-badge text-primary no-underline"
          >
            Xem tất cả →
          </Link>
        </div>

        {/* Banner + desktop product grid */}
        {/* Tablet: banner above the cards. Wide screens: side by side, and the banner stretches to the
            card grid's height so no empty band sits under it. */}
        <div className="xl:grid xl:grid-cols-[1.15fr_2fr] xl:items-stretch xl:gap-6">
          {/* Sale banner */}
          <div className="relative overflow-hidden bg-primary rounded-2xl md:rounded-[20px] mb-[18px] md:mb-6 xl:mb-0 px-[22px] pt-[22px] pb-[24px] md:px-9 md:py-10 md:flex md:flex-col md:justify-center">
            <p className="font-sans font-bold text-[11px] md:text-[12px] tracking-[0.16em] text-[#ffe1da] mb-2 md:mb-3 m-0">
              ƯU ĐÃI ĐANG DIỄN RA
            </p>
            <p className="font-serif font-medium text-[38px] md:text-[56px] leading-none text-neutral-canvas mb-[6px] md:mb-3 m-0">
              Giá khuyến mãi
            </p>
            <p className="font-sans text-body md:text-[15px] text-[#ffeae5] mb-[18px] md:mb-7 m-0">
              Giá ưu đãi áp dụng cho sản phẩm trong thời gian được hiển thị.
            </p>
            <Link href="/shop" className="self-start bg-neutral-canvas text-primary border-none rounded-lg md:rounded-[10px] py-3 px-[22px] md:px-[26px] font-sans font-bold text-label md:text-[12px] tracking-button cursor-pointer hover:opacity-90 transition-opacity">
              MUA NGAY
            </Link>
          </div>

          {/* A short sale list stays in compact rows instead of stretching to the banner height. */}
          <div className="hidden content-start gap-5 md:grid md:grid-cols-2">
            {items.map((item) => (
              <Link
                href={`/product/${item.id}`}
                key={item.id}
                // In two columns, an odd last card spans the row instead of leaving an empty cell.
                className="md:last:odd:col-span-2 flex min-w-0 items-center gap-4 rounded-2xl border border-neutral-border bg-neutral-surface p-[14px] text-inherit no-underline transition-colors hover:border-primary"
              >
                {/* Card image with discount badge. */}
                <div className="relative flex-none w-[108px] h-[108px] rounded-xl overflow-hidden bg-neutral-raised">
                  <ProductImage src={item.imageUrl} alt={item.name} sizes="108px" />
                  <span className="absolute top-2 left-2 px-[9px] py-1 rounded-[7px] font-sans font-bold text-[10px] bg-primary text-white">
                    {item.discountLabel ?? `-${item.discountPercent}%`}
                  </span>
                </div>
                {/* Card name, materials, sale price, and original price. */}
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <h3 className="font-serif font-medium text-[19px] leading-[1.15] mb-1 m-0">
                    {item.name}
                  </h3>
                  <p className="font-sans text-[12px] text-text-muted mb-[10px] m-0">
                    {item.materials}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-sans font-bold text-[16px] text-primary">
                      {formatVND(item.price)}
                    </span>
                    <span className="font-sans text-[12px] text-text-muted line-through">
                      {formatVND(item.originalPrice)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </Container>

      {/* Mobile: horizontal scroll strip of vertical cards */}
      <div className="md:hidden flex gap-[14px] overflow-x-auto px-margin-mobile pb-1 no-scrollbar">
        {items.map((item) => (
          <Link href={`/product/${item.id}`} key={item.id} className="flex-none w-[152px] text-inherit no-underline">
            <div className="relative h-[122px] rounded-[14px] bg-neutral-surface overflow-hidden mb-[10px]">
              <ProductImage src={item.imageUrl} alt={item.name} sizes="152px" />
              <span className="absolute top-[9px] left-[9px] px-[9px] py-1 rounded-[7px] font-sans font-bold text-[10px] tracking-[0.04em] bg-primary text-white">
                {item.discountLabel ?? `-${item.discountPercent}%`}
              </span>
            </div>
            <h3 className="font-serif font-medium text-heading-sm leading-[1.15] mb-1 m-0">
              {item.name}
            </h3>
            <p className="font-sans text-[12px] text-text-muted mb-[7px] m-0">{item.materials}</p>
            <div className="flex items-center gap-2">
              <span className="font-sans font-bold text-[15px] text-primary">
                {formatVND(item.price)}
              </span>
              <span className="font-sans text-[12px] text-text-muted line-through">
                {formatVND(item.originalPrice)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
