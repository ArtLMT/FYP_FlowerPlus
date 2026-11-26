import type { Category } from "@/lib/services/categories";
import { discountPercentOf, type PublicProductSummary } from "@/lib/services/products";
import { addDays, formatCalendarDate, formatShopDateTime, shopToday } from "@/lib/utils";

/**
 * The home page banners are built from data the shop already keeps — the next dated occasion,
 * running sales, the shopper's vouchers and the custom builder — so staff never maintain a banner
 * screen (decision record 2026-11-21, "Storefront layout").
 */
export interface PromoSlide {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  /** Dedicated artwork for general banners; product photo for a product-specific sale. */
  imageUrl: string | null;
}

export const BANNER_IMAGES = {
  brand: "/images/banners/brand.webp",
  occasion: "/images/banners/occasion.webp",
  voucher: "/images/banners/voucher.webp",
  custom: "/images/banners/custom.webp",
  collection: "/images/banners/collection.webp",
} as const;

/** An occasion this many days away or fewer gets the countdown banner. */
const OCCASION_WINDOW_DAYS = 45;

export interface NextOccasion {
  category: Category;
  date: string;
  daysLeft: number;
}

/** The nearest category whose occasion date is today or within the window, if any. */
export function nextOccasion(categories: Category[], today = shopToday()): NextOccasion | null {
  const last = addDays(today, OCCASION_WINDOW_DAYS);
  const upcoming = categories
    .filter((category): category is Category & { occasionDate: string } =>
      Boolean(category.occasionDate) && category.occasionDate! >= today && category.occasionDate! <= last)
    .sort((left, right) => left.occasionDate.localeCompare(right.occasionDate))[0];
  if (!upcoming) return null;
  const daysLeft = Math.round(
    (Date.parse(`${upcoming.occasionDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000,
  );
  return { category: upcoming, date: upcoming.occasionDate, daysLeft };
}

/** Slides from the server's data: occasion countdown, then the biggest running sale. */
export function serverSlides(occasion: NextOccasion | null, products: PublicProductSummary[]): PromoSlide[] {
  const slides: PromoSlide[] = [];

  if (occasion) {
    slides.push({
      key: "occasion",
      eyebrow: `${formatCalendarDate(occasion.date).slice(0, 5)} · ${occasion.category.name.toUpperCase()}`,
      title: occasion.daysLeft === 0 ? `Hôm nay là ${occasion.category.name}` : `Còn ${occasion.daysLeft} ngày đến ${occasion.category.name}`,
      body: "Hoa được làm theo đơn — đặt trước để cửa hàng kịp chuẩn bị cho ngày giao bạn chọn.",
      cta: "XEM HOA CHO DỊP NÀY",
      href: `/shop?category=${encodeURIComponent(occasion.category.id)}`,
      imageUrl: BANNER_IMAGES.occasion,
    });
  }

  const onSale = products.filter((product) => product.sale !== null);
  if (onSale.length > 0) {
    const best = [...onSale].sort((left, right) => (discountPercentOf(right) ?? 0) - (discountPercentOf(left) ?? 0))[0];
    const top = discountPercentOf(best) ?? 0;
    slides.push({
      key: "sale",
      eyebrow: "ĐANG GIẢM GIÁ",
      title: top > 0 ? `Giảm đến ${top}%` : "Đang có ưu đãi",
      body: `${onSale.length} mẫu hoa đang giảm giá, ưu đãi đến ${formatShopDateTime(best.sale!.endsAt).slice(0, 10)}.`,
      cta: "XEM ƯU ĐÃI",
      href: `/product/${best.id}`,
      imageUrl: best.mainImageUrl,
    });
  }

  return slides;
}

/** The always-present slide, so the banner is never empty. */
export const BRAND_SLIDE: PromoSlide = {
  key: "brand",
  eyebrow: "HOA TƯƠI THỦ CÔNG",
  title: "Hoa cho mọi khoảnh khắc",
  body: "Mỗi bó hoa được làm sau khi cửa hàng xác nhận đơn của bạn.",
  cta: "KHÁM PHÁ NGAY",
  href: "/shop",
  imageUrl: BANNER_IMAGES.brand,
};
