"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ProductImage from "@/components/ui/ProductImage";
import ProductCard from "@/features/catalog/components/ProductCard";
import { useAddToCart } from "@/features/catalog/hooks/use-add-to-cart";
import {
  discountPercentOf,
  type ProductDetail,
  type PublicProductSummary,
  type PublicRecipeLine,
} from "@/lib/services/products";
import { DELIVERY_AREA, DELIVERY_HOURS } from "@/lib/shop";
import { formatShopDateTime, formatVND } from "@/lib/utils";

const UNIT_LABEL: Record<PublicRecipeLine["unit"], string> = {
  STEM: "cành",
  PIECE: "cái",
  METRE: "m",
  SHEET: "tờ",
};

/** How many occasions the summary names before "+N" (the full list is in "Chi tiết sản phẩm"). */
const SUMMARY_OCCASIONS = 2;

const CARE_TIPS = [
  "Cắt chéo khoảng 2 cm ở gốc mỗi cành trước khi cắm để hoa hút nước tốt hơn.",
  "Dùng bình sạch với nước mát, thay nước và cắt lại gốc sau mỗi 2 ngày.",
  "Đặt hoa tránh nắng trực tiếp, máy sưởi, quạt nóng và trái cây đang chín.",
];

/** "10 cành Hồng đỏ" */
function recipeText(line: PublicRecipeLine) {
  return `${line.quantity} ${UNIT_LABEL[line.unit]} ${line.name}`;
}

/**
 * Product detail screen (decision record 2026-11-21, "Storefront layout").
 *
 * UI map:
 * - Breadcrumb (desktop): Trang chủ › arrangement style › product.
 * - Top block: photo with thumbnails | buy box (style label, name, price, short summary, buttons).
 *   Nothing is sticky: the details live in full-width sections below, as on Shopee and Lazada.
 * - Full-width sections: "Chi tiết sản phẩm", "Mô tả sản phẩm", "Giao hàng và lưu ý", "Cách giữ hoa tươi".
 * - "Có thể bạn cũng thích" row.
 * - Phone: a buy bar fixed at the bottom replaces the tab bar (BottomNav hides itself on /product).
 */
export default function ProductDetailView({
  product,
  related,
}: {
  product: ProductDetail;
  related: PublicProductSummary[];
}) {
  const [activeImage, setActiveImage] = useState(0);
  useLayoutEffect(() => {
    // Next may retain the homepage's scroll when this taller page is already in view.
    // Keep explicit section links working while opening an ordinary product URL at the top.
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [product.id]);
  const { adding, addToCart } = useAddToCart(product.id);
  const { availability, images } = product;
  const shownIndex = Math.min(activeImage, Math.max(0, images.length - 1));
  const visibleImage = images[shownIndex];
  const recipe = product.recipe ?? [];
  const flowers = recipe.filter((line) => line.type === "FLOWER");
  const decorations = recipe.filter((line) => line.type === "DECORATION");
  const onSale = product.effectivePrice < product.basePrice;
  const discount = discountPercentOf(product);
  const extraOccasions = product.categories.length - SUMMARY_OCCASIONS;
  const styleHref = product.arrangementType
    ? `/shop?arrangement=${encodeURIComponent(product.arrangementType.id)}`
    : "/shop";
  const buyDisabled = !availability.canBuy || adding;

  return (
    <main className="mx-auto w-full max-w-[1240px] md:px-10 md:pt-6">
      {/* Breadcrumb (desktop): where this product sits in the catalog. */}
      <nav aria-label="Đường dẫn" className="mb-5 hidden font-sans text-body-sm text-text-muted md:block">
        <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
          <li><Link href="/" className="hover:text-primary">Trang chủ</Link></li>
          <li aria-hidden="true">›</li>
          <li>
            <Link href={styleHref} className="hover:text-primary">
              {product.arrangementType?.name ?? "Bộ sưu tập"}
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page" className="max-w-[40ch] truncate text-text-secondary">{product.name}</li>
        </ol>
      </nav>

      {/* Top block: photos beside the buy box. Neither column is sticky. */}
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-12">
        {/* Photos. */}
        <div>
          <div className="relative aspect-square bg-neutral-raised md:overflow-hidden md:rounded-2xl">
            <ProductImage
              src={visibleImage?.contentUrl}
              alt={product.name}
              priority
              sizes="(max-width: 768px) 100vw, 540px"
            />
            {images.length > 1 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-0.5 font-sans text-label font-bold text-white md:hidden">
                {shownIndex + 1}/{images.length}
              </span>
            )}
          </div>

          {/* Thumbnails; only shown when there is more than one image. */}
          {images.length > 1 && (
            <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pt-3 md:px-0 md:pt-4">
              {images.map((image, index) => (
                <Button
                  key={image.id}
                  onClick={() => setActiveImage(index)}
                  className={`relative h-16 w-16 flex-none overflow-hidden rounded-[10px] md:h-20 md:w-20 ${
                    index === shownIndex ? "border-2 border-primary" : "border border-neutral-border"
                  }`}
                  aria-label={`Ảnh ${index + 1}`}
                  aria-pressed={index === shownIndex}
                >
                  <ProductImage src={image.contentUrl} alt="" sizes="80px" />
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Buy box. */}
        <div className="px-5 pt-5 md:px-0 md:pt-2">
          {/* One label: the arrangement style. Occasions are in the summary and the details. */}
          {product.arrangementType && (
            <Link
              href={styleHref}
              className="font-sans text-body-sm font-bold uppercase tracking-badge text-primary-deep hover:underline"
            >
              {product.arrangementType.name}
            </Link>
          )}
          <h1 className="m-0 mt-1 font-serif text-[32px] font-medium leading-[1.1] text-text-primary md:text-[40px]">
            {product.name}
          </h1>

          {/* Price: the price to pay, then the old price and discount while a sale runs. */}
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-sans text-[28px] font-bold leading-tight text-primary md:text-[32px]">
                {onSale && <span className="sr-only">Giá khuyến mãi </span>}
                {formatVND(product.effectivePrice)}
              </span>
              {onSale && (
                <>
                  <span className="font-sans text-body text-text-muted line-through">
                    <span className="sr-only">Giá gốc </span>{formatVND(product.basePrice)}
                  </span>
                  {discount !== undefined && (
                    <span className="rounded-full bg-primary px-2 py-0.5 font-sans text-label font-bold text-white">-{discount}%</span>
                  )}
                </>
              )}
            </div>
            {product.sale && (
              <p className="m-0 mt-1 font-sans text-body-sm text-text-muted">
                Ưu đãi đến {formatShopDateTime(product.sale.endsAt)}
              </p>
            )}
          </div>

          {/* Short summary built from the product's data (Bloom & Wild "In a nutshell"). */}
          <ul className="m-0 mt-5 flex list-none flex-col gap-2.5 p-0 font-sans text-body text-text-secondary">
            {flowers.length > 0 && (
              <li className="flex gap-2.5">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }} aria-hidden="true">local_florist</span>
                <span>{flowers.slice(0, 3).map(recipeText).join(", ")}{flowers.length > 3 && ", …"}</span>
              </li>
            )}
            <li className="flex gap-2.5">
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }} aria-hidden="true">
                {availability.canBuy ? "schedule" : "block"}
              </span>
              <span><strong className="font-bold text-text-primary">{availability.title}.</strong> {availability.detail}</span>
            </li>
            {product.categories.length > 0 && (
              <li className="flex gap-2.5">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }} aria-hidden="true">celebration</span>
                <span>
                  Hợp dịp{" "}
                  {product.categories.slice(0, SUMMARY_OCCASIONS).map((category, index) => (
                    <span key={category.id}>
                      {index > 0 && ", "}
                      <Link href={`/shop?category=${encodeURIComponent(category.id)}`} className="font-bold text-text-primary hover:text-primary">
                        {category.name}
                      </Link>
                    </span>
                  ))}
                  {extraOccasions > 0 && (
                    <a href="#product-details" className="ml-1 text-primary hover:underline">+{extraOccasions}</a>
                  )}
                </span>
              </li>
            )}
            <li className="flex gap-2.5">
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }} aria-hidden="true">local_shipping</span>
              <span>Giao trong {DELIVERY_AREA}, {DELIVERY_HOURS}. Phí GHN hiện trước khi đặt.</span>
            </li>
          </ul>

          {/* Buttons (desktop). Phones use the fixed buy bar at the bottom. */}
          <div className="mt-6 hidden grid-cols-2 gap-[14px] md:grid">
            <Button
              onClick={() => void addToCart(false)}
              disabled={buyDisabled}
              className="rounded-full border-[1.5px] border-primary py-4 font-sans text-body-sm font-bold tracking-button text-primary hover:bg-neutral-surface"
            >
              THÊM VÀO GIỎ
            </Button>
            <Button
              onClick={() => void addToCart(true)}
              disabled={buyDisabled}
              className="rounded-full bg-primary py-4 font-sans text-body-sm font-bold tracking-button text-white hover:bg-primary-hover"
            >
              MUA NGAY
            </Button>
          </div>

          {/* The way into the custom builder (custom orders are the core feature). */}
          <Link
            href="/custom"
            className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-secondary px-4 py-3 font-sans text-body-sm text-text-secondary hover:border-primary hover:text-primary"
          >
            <span>Muốn đổi hoa, màu hay số lượng? <strong className="font-bold text-primary">Tự thiết kế bó hoa</strong></span>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      </div>

      {/* Full-width detail sections. */}
      <div className="mt-8 flex flex-col gap-4 px-5 md:mt-12 md:gap-6 md:px-0">
        <section
          id="product-details"
          aria-labelledby="product-details-heading"
          className="scroll-mt-28 rounded-2xl border border-neutral-border bg-neutral-surface p-5 md:p-8"
        >
          <h2 id="product-details-heading" className="m-0 font-serif text-heading-md font-medium text-text-primary">Chi tiết sản phẩm</h2>
          <dl className="m-0 mt-3 font-sans text-body">
            {product.arrangementType && (
              <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-neutral-border py-3 md:grid-cols-[200px_1fr]">
                <dt className="text-text-muted">Kiểu cắm</dt>
                <dd className="m-0 text-text-primary">
                  <Link href={styleHref} className="hover:text-primary">{product.arrangementType.name}</Link>
                </dd>
              </div>
            )}
            {flowers.length > 0 && (
              <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-neutral-border py-3 md:grid-cols-[200px_1fr]">
                <dt className="text-text-muted">Hoa</dt>
                <dd className="m-0 text-text-primary">{flowers.map(recipeText).join(", ")}</dd>
              </div>
            )}
            {decorations.length > 0 && (
              <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-neutral-border py-3 md:grid-cols-[200px_1fr]">
                <dt className="text-text-muted">Phụ kiện</dt>
                <dd className="m-0 text-text-primary">{decorations.map(recipeText).join(", ")}</dd>
              </div>
            )}
            {product.categories.length > 0 && (
              <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-neutral-border py-3 md:grid-cols-[200px_1fr]">
                <dt className="text-text-muted">Phù hợp dịp</dt>
                <dd className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-text-primary">
                  {product.categories.map((category) => (
                    <Link key={category.id} href={`/shop?category=${encodeURIComponent(category.id)}`} className="hover:text-primary">
                      {category.name}
                    </Link>
                  ))}
                </dd>
              </div>
            )}
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3 md:grid-cols-[200px_1fr]">
              <dt className="text-text-muted">Cách đặt</dt>
              <dd className="m-0 text-text-primary">{availability.title}. {availability.detail}</dd>
            </div>
          </dl>
        </section>

        {product.description.trim() && (
          <section aria-labelledby="product-description-heading" className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 md:p-8">
            <h2 id="product-description-heading" className="m-0 font-serif text-heading-md font-medium text-text-primary">Mô tả sản phẩm</h2>
            {/* whitespace-pre-line keeps the line breaks staff typed. */}
            <p className="m-0 mt-3 max-w-[75ch] whitespace-pre-line font-sans text-body leading-[1.75] text-text-secondary md:text-body-lg">
              {product.description}
            </p>
          </section>
        )}

        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          <section aria-labelledby="product-delivery-heading" className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 md:p-8">
            <h2 id="product-delivery-heading" className="m-0 font-serif text-heading-sm font-medium text-text-primary md:text-heading-md">Giao hàng và lưu ý</h2>
            <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 font-sans text-body leading-relaxed text-text-secondary">
              <li>Giao trong {DELIVERY_AREA}, từ {DELIVERY_HOURS}. Ngày và khung giờ bạn chọn là mong muốn, cửa hàng sắp xếp theo đó.</li>
              <li>Giao qua GHN. Phí giao hàng hiện ở bước xác nhận, trước khi bạn đặt.</li>
              <li>Thanh toán khi nhận hàng (COD) hoặc trực tuyến (mô phỏng); đơn gửi tặng thanh toán trực tuyến.</li>
              <li>
                Xem thêm <Link href="/policies/delivery" className="text-primary underline">chính sách giao hàng</Link> và{" "}
                <Link href="/policies/orders" className="text-primary underline">chính sách đặt hàng, hủy đơn</Link>.
              </li>
            </ul>
          </section>
          <section aria-labelledby="product-care-heading" className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 md:p-8">
            <h2 id="product-care-heading" className="m-0 font-serif text-heading-sm font-medium text-text-primary md:text-heading-md">Cách giữ hoa tươi</h2>
            <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 font-sans text-body leading-relaxed text-text-secondary">
              {CARE_TIPS.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        </div>
      </div>

      {/* Related products. */}
      {related.length > 0 && (
        <section className="mt-10 px-5 md:mt-14 md:px-0" aria-labelledby="related-products-heading">
          <h2 id="related-products-heading" className="m-0 mb-4 font-serif text-heading-md font-medium md:mb-6 md:text-[32px]">
            Có thể bạn cũng thích
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5">
            {related.map((candidate) => <ProductCard key={candidate.id} product={candidate} />)}
          </div>
        </section>
      )}

      {/* Phone buy bar: always in reach, like Shopee, Lazada and TikTok Shop. */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-border bg-neutral-canvas/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur md:hidden">
        <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-2">
          <div className="min-w-[88px] pr-1">
            <p className="m-0 font-sans text-[17px] font-bold leading-tight text-primary">{formatVND(product.effectivePrice)}</p>
            {onSale && <p className="m-0 font-sans text-label text-text-muted line-through">{formatVND(product.basePrice)}</p>}
          </div>
          <Button
            onClick={() => void addToCart(false)}
            disabled={buyDisabled}
            className="rounded-full border-[1.5px] border-primary py-3 font-sans text-label font-bold tracking-button text-primary"
          >
            THÊM VÀO GIỎ
          </Button>
          <Button
            onClick={() => void addToCart(true)}
            disabled={buyDisabled}
            className="rounded-full bg-primary py-3 font-sans text-label font-bold tracking-button text-white"
          >
            MUA NGAY
          </Button>
        </div>
      </div>
    </main>
  );
}
