import { api, asApiError, path, withQuery, type Page } from "@/lib/api";
import type { FeaturedItem } from "@/lib/types";
import { formatShopDateTime, formatVND } from "@/lib/utils";

/**
 * Public Product catalog and active sale prices come from the backend.
 */

export type PublicProductType = "PRE_ORDER" | "PRE_MADE";

export interface PublicProductCategory {
  id: string;
  name: string;
}

export interface PublicProductImage {
  id: string;
  contentUrl: string;
  displayOrder: number;
}

export interface PublicSaleSummary {
  saleId: string;
  discountType: "FIXED" | "PERCENTAGE";
  discountValue: number;
  endsAt: string;
}

/** Public-safe card data returned by GET /api/products. */
export interface PublicProductSummary {
  id: string;
  name: string;
  type: PublicProductType;
  basePrice: number;
  effectivePrice: number;
  sale: PublicSaleSummary | null;
  categories: PublicProductCategory[];
  /** Its arrangement style ("Kiểu cắm", BR-PROD-22); null until staff set one. */
  arrangementType: PublicProductCategory | null;
  mainImageUrl: string | null;
  /** A new order can be placed now: an Active PreOrder whose recipe materials are all Active (BR-PROD-12). */
  orderable: boolean;
}

/** One recipe line shown as "Thành phần" on the product page (P-REP-03). Never cost or batch data. */
export interface PublicRecipeLine {
  materialId: string;
  name: string;
  type: "FLOWER" | "DECORATION";
  unit: "STEM" | "PIECE" | "METRE" | "SHEET";
  quantity: number;
}

/** Public-safe detail data returned by GET /api/products/{id}. */
interface PublicProductDetailResponse extends Omit<PublicProductSummary, "mainImageUrl"> {
  description: string;
  images: PublicProductImage[];
  /** Absent until the backend sends it; an empty list hides the section. */
  recipe?: PublicRecipeLine[];
}

/** Whether the customer can buy now, and how to say so. Checkout rechecks the whole Cart anyway. */
export interface ProductAvailability {
  canBuy: boolean;
  title: string;
  detail: string;
}

export interface ProductDetail extends PublicProductDetailResponse {
  /** Sorted by display order. */
  images: PublicProductImage[];
  availability: ProductAvailability;
}

/** Active products, optionally only the first `limit`. */
export async function getProducts(limit?: number): Promise<PublicProductSummary[]> {
  const page = await api<Page<PublicProductSummary>>(withQuery("/api/products", { page: 0, size: 100 }));
  return page.content.slice(0, limit);
}

/** The product, or undefined when it does not exist or is not Active. */
export async function getProduct(id: string): Promise<ProductDetail | undefined> {
  try {
    const product = await api<PublicProductDetailResponse>(path`/api/products/${id}`);
    return {
      ...product,
      images: [...product.images].sort((left, right) => left.displayOrder - right.displayOrder),
      availability: availabilityOf(product),
    };
  } catch (cause) {
    if (asApiError(cause).status === 404) return undefined;
    throw cause;
  }
}

/**
 * Up to five other products for "Có thể bạn cũng thích": those sharing an occasion first, then those
 * with the same arrangement style, then the newest, so a small catalog still fills the row.
 */
export async function getRelatedProducts(product: ProductDetail): Promise<PublicProductSummary[]> {
  const categoryIds = new Set(product.categories.map((category) => category.id));
  const others = (await getProducts()).filter((candidate) => candidate.id !== product.id);
  const score = (candidate: PublicProductSummary) =>
    (candidate.categories.some((category) => categoryIds.has(category.id)) ? 2 : 0)
    + (product.arrangementType && candidate.arrangementType?.id === product.arrangementType.id ? 1 : 0);
  // Array.prototype.sort is stable, so equal scores keep the backend's newest-first order.
  return [...others].sort((left, right) => score(right) - score(left)).slice(0, 5);
}


/**
 * The discount as a whole percent, rounded down so a badge never claims more than the real saving
 * (680.000đ → 580.000đ is "-14%"). Fixed-amount sales get one too, so every sale card looks alike.
 * Undefined when the product is not cheaper than its base price.
 */
export function discountPercentOf(product: Pick<PublicProductSummary, "basePrice" | "effectivePrice">) {
  if (product.basePrice <= 0 || product.effectivePrice >= product.basePrice) return undefined;
  return Math.max(1, Math.floor((product.basePrice - product.effectivePrice) * 100 / product.basePrice));
}

export async function getSaleItems(): Promise<FeaturedItem[]> {
  const products = await getProducts();
  return products.filter((product) => product.sale !== null).map((product) => {
    const sale = product.sale!;
    // formatVND and shop time, like every other price and date on the storefront.
    const amount = sale.discountType === "PERCENTAGE" ? `${sale.discountValue}%` : formatVND(sale.discountValue);
    return {
      id: product.id,
      name: product.name,
      // Date only (shop time): the time makes the line wrap in the narrow sale cards.
      materials: `Giảm ${amount} đến ${formatShopDateTime(sale.endsAt).slice(0, 10)}`,
      price: product.effectivePrice,
      originalPrice: product.basePrice,
      discountPercent: discountPercentOf(product) ?? 0,
      discountLabel: `-${amount}`,
      imageUrl: product.mainImageUrl ?? "",
    };
  });
}

/**
 * Purchase state; the product cards and the product page both use it. A PreOrder is never out of
 * stock — the shop prepares its materials after confirming the order — but it is unavailable for new
 * orders while a recipe material is no longer used (`orderable` false, BR-PROD-12).
 */
export function availabilityOf(product: Pick<PublicProductSummary, "type" | "orderable">): ProductAvailability {
  if (product.type !== "PRE_ORDER") {
    return { canBuy: false, title: "Chưa mở bán trực tuyến", detail: "Sản phẩm làm sẵn sẽ được mở bán sau." };
  }
  if (!product.orderable) {
    return { canBuy: false, title: "Tạm ngừng nhận đơn", detail: "Sản phẩm này tạm thời không nhận đơn mới." };
  }
  return {
    canBuy: true,
    title: "Có thể đặt trước",
    detail: "Cửa hàng chuẩn bị hoa và nguyên liệu sau khi xác nhận đơn của bạn.",
  };
}
