import { notFound } from "next/navigation";
import ProductDetailView from "@/features/catalog/components/ProductDetailView";
import { getProduct, getRelatedProducts } from "@/lib/services/products";

/**
 * Product detail page — /product/[id].
 * Lives in the (storefront) group, so it gets the Header, Footer and chat button like the other
 * shopping pages. On phones the tab bar hides itself here; the page's own buy bar takes its place.
 * The gallery, buy box, detail sections and related row live in
 * `features/catalog/components/ProductDetailView.tsx`.
 */
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const related = await getRelatedProducts(product);

  return <ProductDetailView product={product} related={related} />;
}
