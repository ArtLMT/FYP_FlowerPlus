/**
 * Display models shaped from API data for the storefront.
 * Raw API response types live next to their domain service in lib/services.
 */

/** A featured / on-sale item shown in the sale strip. */
export interface FeaturedItem {
  id: string;
  name: string;
  materials: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  /** Formatted campaign discount, including fixed-amount sales. */
  discountLabel?: string;
  imageUrl: string;
}
