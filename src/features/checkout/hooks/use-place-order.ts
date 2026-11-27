import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { asApiError } from "@/lib/api";
import { useResource } from "@/lib/hooks/use-resource";
import { getAddresses, hasDeliveryArea } from "@/lib/services/addresses";
import { quoteShippingFee } from "@/lib/services/shipping";
import { placeOrder, type PaymentMethod } from "@/lib/services/orders";
import { useCart } from "@/features/cart/cart-provider";
import { isWishOpen, readSelection, readVoucherCode, savePlacedOrder, saveVoucherCode } from "@/features/checkout/checkout-session";
import { previewVoucher, type VoucherPreview } from "@/lib/services/vouchers";

/**
 * Checkout step 2: review the current Cart with the chosen address, date, slot and note, then place
 * a COD or simulated online order. Only those and the Cart version shown are sent; the server prices the Order itself.
 * A failure keeps every Cart line and re-reads the Cart so its flags are current.
 */
export function usePlaceOrder() {
  const router = useRouter();
  const { cart, refresh } = useCart();
  const [selection] = useState(readSelection);
  const addresses = useResource(getAddresses, selection ? "addresses" : null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [priceChanged, setPriceChanged] = useState<{ currentSubtotal: number; voucherDiscount: number; shippingFee: number; payableTotal: number } | null>(null);
  const [voucherCode, setVoucherCode] = useState(readVoucherCode);
  const [voucherQuote, setVoucherQuote] = useState<VoucherPreview | null>(null);
  /** A saved code the server refused (expired, turned off, used up): dropped and named on the page. */
  const [droppedVoucher, setDroppedVoucher] = useState<string | null>(null);
  const cartVersion = cart?.version;
  const cartSubtotal = cart?.subtotal;
  useEffect(() => {
    if (!voucherCode || cartVersion === undefined) return;
    let live = true;
    void previewVoucher(voucherCode).then((quote) => { if (live) setVoucherQuote(quote); })
      .catch((cause) => {
        if (!live) return;
        setVoucherQuote(null);
        // Only a refusal drops the code; a network failure keeps it so the next quote can succeed.
        const status = asApiError(cause).status;
        if (status >= 400 && status < 500) {
          setDroppedVoucher(voucherCode);
          setVoucherCode(null);
          saveVoucherCode(null);
        }
      });
    return () => { live = false; };
  }, [voucherCode, cartVersion, cartSubtotal]);

  const address = addresses.data?.find((candidate) => candidate.id === selection?.addressId) ?? null;
  const selectionValid = selection !== null && isWishOpen(selection.deliveryDate, selection.deliveryTimeSlot);
  const addressMissing = addresses.data !== undefined && address === null;
  const addressHasArea = address !== null && hasDeliveryArea(address);
  // Re-quoted when the address or the Cart changes. Checkout charges GHN's fee at the moment of ordering;
  // if it moved since this quote, the server answers CHECKOUT_PRICE_CHANGED with the new breakdown.
  const feeQuote = useResource(
    () => quoteShippingFee(address!.id),
    addressHasArea && cartVersion !== undefined ? `shipping-fee-${address!.id}-${cartVersion}` : null,
  );
  const shippingEstimate = address === null ? { state: "loading" as const }
    : !addressHasArea ? { state: "no-area" as const }
      : feeQuote.error ? { state: "error" as const, message: feeQuote.error.message }
        : feeQuote.loading || !feeQuote.data ? { state: "loading" as const }
          : { state: "ready" as const, fee: feeQuote.data.shippingFee };

  async function submit() {
    if (!selection || !cart) return;
    setPlacing(true);
    setPlaceError(null);
    setPriceChanged(null);
    try {
      // Price the order from the quote the customer reviewed on this page, never a fresh one: the server
      // compares expectedTotal with its current total and refuses with CHECKOUT_PRICE_CHANGED if staff
      // changed the voucher or a sale meanwhile (PROM-BUG-01). Only preview here if no quote is loaded yet.
      let quote = voucherQuote;
      if (voucherCode && !quote) {
        quote = await previewVoucher(voucherCode);
        setVoucherQuote(quote);
      }
      const order = await placeOrder({
        addressId: selection.addressId,
        deliveryDate: selection.deliveryDate ?? undefined,
        deliveryTimeSlot: selection.deliveryTimeSlot ?? undefined,
        customerNote: selection.customerNote || undefined,
        cartVersion: cart.version,
        expectedTotal: (quote?.payableTotal ?? cart.subtotal) + shippingFeeFor(shippingEstimate),
        voucherCode: voucherCode ?? undefined,
        paymentMethod,
      });
      savePlacedOrder(order);
      // A zero payable total comes back as Awaiting Confirmation: no payment step, like COD.
      router.push(order.status === "AWAITING_PAYMENT" ? `/payment/${order.id}` : "/checkout/done");
      void refresh();
    } catch (cause) {
      const error = asApiError(cause);
      setPlaceError(error.message);
      if (error.is("CHECKOUT_PRICE_CHANGED")) {
        const { currentSubtotal, voucherDiscount, shippingFee, payableTotal } = error.details;
        if ([currentSubtotal, voucherDiscount, shippingFee, payableTotal].every((value) => typeof value === "number")) {
          setPriceChanged({ currentSubtotal: currentSubtotal as number, voucherDiscount: voucherDiscount as number,
            shippingFee: shippingFee as number, payableTotal: payableTotal as number });
        }
        // The customer has now seen the new totals: reload the voucher quote so the page and the next
        // confirm use them.
        if (voucherCode) {
          await previewVoucher(voucherCode).then(setVoucherQuote, () => setVoucherQuote(null));
        }
      }
      if (!error.isNetworkError) await refresh();
      setPlacing(false);
    }
  }

  return {
    cart,
    selection,
    address,
    /** The saved choice is gone, expired or points at a deleted address: pick again. */
    needsNewSelection: !selectionValid || addressMissing,
    paymentMethod,
    setPaymentMethod,
    placing,
    error: placeError ?? addresses.error?.message ?? null,
    priceChanged,
    voucherCode,
    voucherQuote,
    droppedVoucher,
    /** GHN's fee for the chosen address, charged at checkout (0 for an address without a GHN area). */
    shippingEstimate,
    /** Products after voucher, plus the shipping fee once it is known. */
    payableTotal: (voucherQuote?.payableTotal ?? cart?.subtotal ?? 0) + shippingFeeFor(shippingEstimate),
    submit,
  };
}

/** The fee the server will add: GHN's quote, or 0 when the address has no GHN area. */
function shippingFeeFor(estimate: { state: string; fee?: number }): number {
  return estimate.state === "ready" ? (estimate.fee ?? 0) : 0;
}
