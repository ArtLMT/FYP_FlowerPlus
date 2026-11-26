"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import ProductImage from "@/components/ui/ProductImage";
import { useNotifications } from "@/features/notifications/notifications-provider";
import { useResource } from "@/lib/hooks/use-resource";
import { listUsableVouchers, type UsableVoucher } from "@/lib/services/vouchers";
import { formatCalendarDate, formatVND, voucherLastValidShopDate } from "@/lib/utils";
import { BANNER_IMAGES, BRAND_SLIDE, type PromoSlide } from "@/features/home/promotions";

const ROTATE_MS = 6000;

/** The voucher slide (signed-in shoppers only: the voucher list needs a session). */
function voucherSlide(vouchers: UsableVoucher[]): PromoSlide | null {
  const voucher = vouchers[0];
  if (!voucher) return null;
  const amount = voucher.discountType === "PERCENTAGE" ? `${voucher.discountValue}%` : formatVND(voucher.discountValue);
  // expiresAt is the next midnight after the last valid day, so it is shown as that last day, as on "Mã của tôi".
  const lastDay = formatCalendarDate(voucherLastValidShopDate(voucher.expiresAt));
  return {
    key: "voucher",
    eyebrow: vouchers.length > 1 ? `BẠN CÓ ${vouchers.length} MÃ ƯU ĐÃI` : "MÃ ƯU ĐÃI CỦA BẠN",
    title: `Nhập ${voucher.code} giảm ${amount}`,
    body: voucher.minimumOrderAmount > 0
      ? `Cho đơn từ ${formatVND(voucher.minimumOrderAmount)}, hạn đến ${lastDay}.`
      : `Hạn đến ${lastDay}.`,
    cta: "XEM MÃ CỦA TÔI",
    href: "/account/vouchers",
    imageUrl: BANNER_IMAGES.voucher,
  };
}

/**
 * PromoBanners — the home page's banner band (Shopee/Lazada layout, decision record 2026-11-21):
 * a rotating banner on the left, two fixed banners stacked on the right (below it on phones).
 *
 * Slides come from data the shop already keeps (see features/home/promotions.ts). It rotates every
 * 6 s, pauses while hovered or focused, and does not rotate when the shopper prefers reduced motion.
 */
export default function PromoBanners({ slides: serverSlides, saleCount }: { slides: PromoSlide[]; saleCount: number }) {
  const { signedIn } = useNotifications();
  const { data: vouchers } = useResource(listUsableVouchers, signedIn ? "home:vouchers" : null);
  const slides = useMemo(() => {
    const voucher = signedIn && vouchers ? voucherSlide(vouchers) : null;
    return [...serverSlides, ...(voucher ? [voucher] : []), BRAND_SLIDE];
  }, [serverSlides, signedIn, vouchers]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = index % slides.length;

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const go = (step: number) => setIndex((current) => (current + step + slides.length) % slides.length);

  return (
    <section aria-label="Ưu đãi và tin nổi bật" className="pt-3 md:pt-6">
      <Container>
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-4">
          {/* Rotating banner. */}
          <div
            className="relative h-[190px] overflow-hidden rounded-2xl bg-primary md:h-[360px] md:rounded-3xl"
            aria-roledescription="carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {slides.map((slide, slideIndex) => (
              <div
                key={slide.key}
                className={`absolute inset-0 transition-opacity duration-700 ${slideIndex === active ? "opacity-100" : "pointer-events-none opacity-0"}`}
                aria-hidden={slideIndex !== active}
                aria-roledescription="slide"
                aria-label={`${slideIndex + 1} / ${slides.length}`}
              >
                <ProductImage src={slide.imageUrl ?? BANNER_IMAGES.brand} alt="" priority={slideIndex === 0} sizes="(max-width: 768px) 100vw, 800px" className="brightness-[0.8]" />
                <div className="absolute inset-0 bg-gradient-to-r from-[rgba(70,28,22,0.78)] via-[rgba(70,28,22,0.4)] to-transparent" />
                <div className="absolute inset-0 flex max-w-[560px] flex-col justify-center p-5 md:p-12">
                  <p className="m-0 mb-1.5 font-sans text-[11px] font-bold tracking-[0.16em] text-[#ffe1da] md:mb-3 md:text-[12px]">{slide.eyebrow}</p>
                  <h2 className="m-0 font-serif text-[26px] font-medium leading-[1.1] text-neutral-canvas md:text-[48px]">{slide.title}</h2>
                  <p className="m-0 mt-2 hidden font-sans text-[16px] leading-[1.55] text-[#ffeae5] md:block">{slide.body}</p>
                  <Link
                    href={slide.href}
                    tabIndex={slideIndex === active ? 0 : -1}
                    className="mt-3 self-start rounded-[10px] bg-neutral-canvas px-4 py-2.5 font-sans text-label font-bold tracking-button text-primary hover:opacity-90 md:mt-6 md:px-7 md:py-3.5 md:text-body-sm"
                  >
                    {slide.cta}
                  </Link>
                </div>
              </div>
            ))}

            {/* Controls in one bar at the bottom right, away from the left-aligned text (they used to sit on
                the title). Arrows from md up; the dots alone on phones. */}
            {slides.length > 1 && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/35 p-1 backdrop-blur-sm md:bottom-5 md:right-5">
                <Button
                  onClick={() => go(-1)}
                  aria-label="Banner trước"
                  className="hidden size-9 items-center justify-center rounded-full bg-white/90 text-primary hover:bg-white md:flex"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
                </Button>
                <div className="flex items-center gap-1.5 px-2 py-1.5">
                  {slides.map((slide, slideIndex) => (
                    <Button
                      key={slide.key}
                      onClick={() => setIndex(slideIndex)}
                      aria-label={`Banner ${slideIndex + 1}`}
                      aria-current={slideIndex === active}
                      className={`h-2 rounded-full transition-all ${slideIndex === active ? "w-6 bg-white" : "w-2 bg-white/55"}`}
                    />
                  ))}
                </div>
                <Button
                  onClick={() => go(1)}
                  aria-label="Banner sau"
                  className="hidden size-9 items-center justify-center rounded-full bg-white/90 text-primary hover:bg-white md:flex"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
                </Button>
              </div>
            )}
          </div>

          {/* Two fixed banners: the custom builder (core feature) and the sale or the catalog. */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:grid-rows-2 md:gap-4">
            {/* Both side banners use a photo like the rotating one, with the text on a dark fade at the bottom. */}
            <Link href="/custom" className="group relative flex min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-primary-deep p-4 text-white md:p-6">
              <>
                <ProductImage src={BANNER_IMAGES.custom} alt="" sizes="(max-width: 768px) 50vw, 400px" className="transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(70,28,22,0.92)] via-[rgba(70,28,22,0.6)] to-[rgba(70,28,22,0.1)]" />
              </>
              <span className="relative font-sans text-[10px] font-bold tracking-[0.14em] text-[#ffe1da] md:text-label">THIẾT KẾ RIÊNG</span>
              <span className="relative mt-1 font-serif text-[20px] leading-tight md:text-[28px]">Tự thiết kế bó hoa</span>
              <span className="relative mt-1 hidden font-sans text-body-sm text-[#ffeae5] md:block">Chọn hoa, màu và số lượng — cửa hàng báo giá cho bạn.</span>
            </Link>
            <Link href="/shop" className="group relative flex min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-primary p-4 text-white md:p-6">
              <>
                <ProductImage src={BANNER_IMAGES.collection} alt="" sizes="(max-width: 768px) 50vw, 400px" className="transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(70,28,22,0.92)] via-[rgba(70,28,22,0.6)] to-[rgba(70,28,22,0.1)]" />
              </>
              <span className="relative font-sans text-[10px] font-bold tracking-[0.14em] text-[#ffe1da] md:text-label">
                {saleCount > 0 ? "ĐANG GIẢM GIÁ" : "BỘ SƯU TẬP"}
              </span>
              <span className="relative mt-1 font-serif text-[20px] leading-tight md:text-[28px]">
                {saleCount > 0 ? `${saleCount} mẫu đang giảm` : "Xem tất cả mẫu hoa"}
              </span>
              <span className="relative mt-1 hidden font-sans text-body-sm text-[#ffeae5] md:block">Đặt trước và chọn ngày giao bạn mong muốn.</span>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
