import { getCategories, type Category } from "@/lib/services/categories";
import { getProducts } from "@/lib/services/products";
import { nextOccasion, serverSlides } from "@/features/home/promotions";
import PromoBanners from "@/features/home/components/PromoBanners";
import TrustStrip from "@/features/home/components/TrustStrip";
import SaleSection from "@/features/home/components/SaleSection";
import CustomOrderBanner from "@/features/home/components/CustomOrderBanner";
import ProductsGrid, { type OccasionChip } from "@/features/home/components/ProductsGrid";

/**
 * Homepage — "/" (the (storefront) group folder adds no URL segment).
 * Chrome (Header/Footer/BottomNav) comes from (storefront)/layout.tsx.
 *
 * Order (decision record 2026-11-21, "Storefront layout" and "occasion chips"): promotions first,
 * then the product grid, each product shown once.
 *   1. Banner band: next occasion countdown · biggest sale · the shopper's voucher · brand
 *   2. Service promises
 *   3. Running sales (hidden when there are none)
 *   4. "Tất cả mẫu hoa" with occasion chips that filter it in place; the next dated occasion is
 *      selected first
 *   5. Custom-order banner (the core feature)
 */
export default async function HomePage() {
  const [products, categories] = await Promise.all([
    getProducts(),
    // A category failure only loses the countdown and the chip order; the page still renders.
    getCategories().catch((): Category[] => []),
  ]);
  const occasion = nextOccasion(categories);
  const saleCount = products.filter((product) => product.sale !== null).length;

  // Chips: occasions that have products, the next dated one first.
  const withProducts = new Set(products.flatMap((product) => product.categories.map((category) => category.id)));
  const chips: OccasionChip[] = categories
    .filter((category) => withProducts.has(category.id))
    .map((category) => ({
      id: category.id,
      name: category.name,
      daysLeft: category.id === occasion?.category.id ? occasion.daysLeft : undefined,
    }))
    .sort((left, right) => Number(right.daysLeft !== undefined) - Number(left.daysLeft !== undefined));

  return (
    <main>
      <PromoBanners
        slides={serverSlides(occasion, products)}
        saleCount={saleCount}
      />
      <TrustStrip />
      <SaleSection />
      <ProductsGrid products={products} occasions={chips} initialOccasionId={occasion?.category.id ?? null} />
      <CustomOrderBanner />
      <div className="h-6 md:h-8" aria-hidden="true" />
    </main>
  );
}
