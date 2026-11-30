"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import ProductCard from "@/features/catalog/components/ProductCard";
import type { PublicProductSummary } from "@/lib/services/products";

/** How many products the home grid shows before "Xem tất cả". */
export const HOME_GRID_SIZE = 10;

/** One chip: an occasion (category) that has products. */
export interface OccasionChip {
  id: string;
  name: string;
  /** Days until the occasion, when it is the next dated one (shown as "còn N ngày"). */
  daysLeft?: number;
}

const ALL = "all";

/**
 * ProductsGrid — "Tất cả mẫu hoa", the home page's one product grid, with occasion chips above it
 * that filter the grid in place (Lazada and Tiki feed tabs; decision record 2026-11-21).
 * The next dated occasion's chip comes first and is selected when the page opens.
 * 2 cards per row on phones, 4 on tablets, 5 on wide screens.
 */
export default function ProductsGrid({
  products,
  occasions,
  initialOccasionId = null,
}: {
  products: PublicProductSummary[];
  occasions: OccasionChip[];
  initialOccasionId?: string | null;
}) {
  const [selected, setSelected] = useState<string>(initialOccasionId ?? ALL);

  const countFor = useMemo(() => {
    const counts = new Map<string, number>();
    products.forEach((product) =>
      product.categories.forEach((category) => counts.set(category.id, (counts.get(category.id) ?? 0) + 1)));
    return counts;
  }, [products]);

  const matching = useMemo(
    () => selected === ALL
      ? products
      : products.filter((product) => product.categories.some((category) => category.id === selected)),
    [products, selected],
  );

  if (products.length === 0) return null;

  const selectedChip = occasions.find((occasion) => occasion.id === selected);
  const seeAllHref = selectedChip ? `/shop?category=${encodeURIComponent(selectedChip.id)}` : "/shop";
  const chipClass = (active: boolean) =>
    `flex-none rounded-full border px-4 py-2 font-sans text-body-sm transition-colors ${
      active
        ? "border-primary bg-primary font-bold text-white"
        : "border-neutral-border bg-neutral-surface text-text-secondary hover:border-primary hover:text-primary"
    }`;

  return (
    <section className="pt-10 md:pt-14" aria-labelledby="all-products-heading">
      <Container>
        <h2 id="all-products-heading" className="m-0 mb-4 font-serif text-heading-md font-medium leading-[1.3] text-text-primary md:text-[32px]">
          {selectedChip ? `Hoa cho ${selectedChip.name}` : "Tất cả mẫu hoa"}
        </h2>

        {/* Occasion chips: filter the grid below without leaving the page. */}
        {occasions.length > 0 && (
          <div role="group" aria-label="Lọc theo dịp" className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:mb-6 md:flex-wrap md:px-0">
            <Button onClick={() => setSelected(ALL)} aria-pressed={selected === ALL} className={chipClass(selected === ALL)}>
              Tất cả <span className="opacity-75">({products.length})</span>
            </Button>
            {occasions.map((occasion) => (
              <Button
                key={occasion.id}
                onClick={() => setSelected(occasion.id)}
                aria-pressed={selected === occasion.id}
                className={chipClass(selected === occasion.id)}
              >
                {occasion.name} <span className="opacity-75">({countFor.get(occasion.id) ?? 0})</span>
                {occasion.daysLeft !== undefined && (
                  <span className={`ml-1.5 rounded-full px-1.5 text-label font-bold ${selected === occasion.id ? "bg-white/25" : "bg-tertiary text-primary"}`}>
                    {occasion.daysLeft === 0 ? "hôm nay" : `còn ${occasion.daysLeft} ngày`}
                  </span>
                )}
              </Button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5 lg:grid-cols-5" aria-live="polite">
          {matching.slice(0, HOME_GRID_SIZE).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="pt-6 text-center md:pt-8">
          <Link
            href={seeAllHref}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-primary px-6 py-2.5 font-sans text-body-sm font-bold tracking-button text-primary hover:bg-neutral-surface"
          >
            {selectedChip ? `Xem tất cả hoa ${selectedChip.name}` : "Xem tất cả mẫu hoa"} ({matching.length})
          </Link>
        </div>
      </Container>
    </section>
  );
}
