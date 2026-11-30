import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { availabilityOf, discountPercentOf, type PublicProductSummary } from "@/lib/services/products";
import PriceBlock from "@/components/ui/PriceBlock";

interface ProductCardProps {
  product: PublicProductSummary;
}

/**
 * ProductCard — standard grid card used in Signature Arrangements and Shop.
 *
 * The whole card is a link to the product detail page, so both the homepage
 * grid and the /shop grid navigate on tap. Out-of-stock products stay listed, marked as such.
 */
export default function ProductCard({ product }: ProductCardProps) {
  const availability = availabilityOf(product);

  return (
    <Link
      href={`/product/${product.id}`}
      aria-label={product.name}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-neutral-border bg-neutral-surface transition-colors hover:border-secondary">
      {/* Image, edge to edge like marketplace cards. */}
      <div className="relative aspect-square overflow-hidden bg-neutral-raised">
        <ProductImage
          src={product.mainImageUrl}
          alt={product.name}
          sizes="(max-width: 768px) 50vw, 33vw"
          className="transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-3 text-left md:p-4">
        {/* Arrangement style only; occasions are on the product page (decision record 2026-11-21). */}
        {product.arrangementType && (
          <p className="m-0 mb-0.5 line-clamp-1 font-sans text-label font-bold uppercase tracking-badge text-primary-deep">
            {product.arrangementType.name}
          </p>
        )}
        {/* No reserved heights here, so the price follows the name closely (decision 2026-11-13).
            The price block still sits at the card's bottom, so prices line up across a row. */}
        <h3 className="m-0 line-clamp-2 font-serif text-heading-sm font-medium leading-[1.25] tracking-heading text-text-primary md:text-[20px]">
          {product.name}
        </h3>

        {/* Price block */}
        <div className="mt-auto w-full pt-2">
          <PriceBlock
            price={product.effectivePrice}
            originalPrice={product.effectivePrice < product.basePrice ? product.basePrice : undefined}
            discountPercent={discountPercentOf(product)}
            priceSize="md"
            reserveOriginalLine
          />
        </div>
        {/* Availability badge (in stock / out of stock …). */}
        {/*<span*/}
        {/*  className={`mt-2 self-start rounded-md px-2 py-[2px] font-sans text-label font-bold tracking-badge ${*/}
        {/*    availability.canBuy ? "bg-accent-sage-light text-accent-sage" : "bg-tertiary text-primary"*/}
        {/*  }`}>*/}
        {/*  {availability.title}*/}
        {/*</span>*/}
      </div>
    </Link>
  );
}
