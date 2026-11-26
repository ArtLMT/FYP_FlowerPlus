import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicProductSummary } from "@/lib/services/products";
import {
  activeCount,
  arrangementOptions,
  categoryOptions,
  EMPTY_FILTERS,
  filterProducts,
  filtersToQuery,
  searchProducts,
  sortProducts,
  type FilterKey,
  type ShopSort,
  type Filters,
} from "@/features/catalog/filters";

/**
 * The /shop filter engine. Initial filters come from the URL (so home category links land
 * pre-filtered) and every change is written back with router.replace, so any filtered view is
 * shareable. The search term `query` is kept alongside the filters.
 */
export function useShopFilters(
  products: PublicProductSummary[],
  initial: Filters,
  query: string,
  initialSort: ShopSort = "newest",
) {
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>(initial);
  const [sort, setSortState] = useState<ShopSort>(initialSort);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visible = useMemo(
    () => sortProducts(filterProducts(searchProducts(products, query), filters), sort),
    [products, filters, query, sort],
  );
  const categories = useMemo(() => categoryOptions(products), [products]);
  const arrangements = useMemo(() => arrangementOptions(products), [products]);

  /** Build /shop?… preserving the current search term alongside the filters. */
  const urlFor = (next: Filters, nextSort: ShopSort = sort) => {
    const params = new URLSearchParams(filtersToQuery(next));
    if (query) params.set("q", query);
    if (nextSort !== "newest") params.set("sort", nextSort);
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  };

  const apply = (next: Filters) => {
    setFilters(next);
    router.replace(urlFor(next), { scroll: false });
  };

  const toggle = (group: FilterKey, value: string) => {
    const current = filters[group];
    const nextGroup = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    apply({ ...filters, [group]: nextGroup });
  };

  const setSort = (next: ShopSort) => {
    setSortState(next);
    router.replace(urlFor(filters, next), { scroll: false });
  };

  /** Drop the search term but keep the active filters. */
  const clearQuery = () => {
    const qs = filtersToQuery(filters);
    router.push(qs ? `/shop?${qs}` : "/shop");
  };

  return {
    filters,
    sort,
    setSort,
    categories,
    arrangements,
    visible,
    activeCount: activeCount(filters),
    toggle,
    clear: () => apply(EMPTY_FILTERS),
    clearQuery,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  };
}
