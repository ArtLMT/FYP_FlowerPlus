import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { asApiError, type ApiError } from "@/lib/api";
import { useResource } from "@/lib/hooks/use-resource";
import { getAddresses, hasDeliveryArea, type AccountAddress } from "@/lib/services/addresses";
import { getCustomOrderOptions, submitCustomOrder, type CustomOrderOptions, type CustomPriceChange } from "@/lib/services/custom-orders";
import type { DeliveryTimeSlot } from "@/lib/services/orders";
import { quoteCustomShippingFee } from "@/lib/services/shipping";
import { shippingFeeOf, type ShippingEstimate } from "@/features/custom-order/ShippingFeeRow";
import { useCart } from "@/features/cart/cart-provider";
import { openSlots } from "@/features/checkout/checkout-session";
import { MAX_LINES, useMaterialQuantities } from "@/features/custom-order/hooks/use-material-quantities";
import { shopToday } from "@/lib/utils";

async function loadBuilder(): Promise<{ options: CustomOrderOptions; addresses: AccountAddress[] }> {
  const [options, addresses] = await Promise.all([getCustomOrderOptions(), getAddresses()]);
  return { options, addresses };
}

/**
 * The "Thiết kế bó hoa" form: one arrangement type, flowers and optional decorations with quantities,
 * notes, an address and an optional delivery wish. The estimate on screen comes from the options; the
 * server prices the request itself. Submitting asks for confirmation, then opens the new order's page.
 */
export function useCustomBuilder() {
  const router = useRouter();
  const { shopper } = useCart();
  const data = useResource(loadBuilder, "custom-builder");
  const materialQuantities = useMaterialQuantities();
  const { quantities, picks, onRemoveMany } = materialQuantities;
  const [materialsRefresh, setMaterialsRefresh] = useState(0);
  const [pickedTypeId, setTypeId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [pickedAddressId, setAddressId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<DeliveryTimeSlot | "">("");
  /** The server's price after CHECKOUT_PRICE_CHANGED: shown in the dialog and sent once the customer agrees. */
  const [priceChange, setPriceChange] = useState<CustomPriceChange | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<string[] | null>(null);

  const options = data.data?.options;
  const addresses = data.data?.addresses ?? [];
  const addressId = pickedAddressId
    ?? addresses.find((address) => address.isDefault)?.id
    ?? addresses[0]?.id
    ?? null;
  // A type the shop has just stopped offering counts as not chosen, so the customer is asked again.
  const type = options?.arrangementTypes.find((candidate) => candidate.id === pickedTypeId) ?? null;

  // Picks are kept as they were when chosen, whichever page of the catalog is on screen; the server
  // prices the request itself. A line whose box is being retyped stays on screen but is not sent.
  const picked = Object.keys(quantities)
    .filter((id) => picks[id] !== undefined)
    .map((id) => ({ material: picks[id], quantity: Number(quantities[id]) || 0 }));
  const chosen = picked.filter((line) => line.quantity > 0);
  const hasFlower = chosen.some((line) => line.material.type === "FLOWER");
  const subtotal = Math.round(chosen.reduce((sum, line) => sum + line.material.sellingPrice * line.quantity, 0));
  const fee = type?.labourFee ?? null;

  const address = addresses.find((candidate) => candidate.id === addressId) ?? null;
  const addressHasArea = address !== null && hasDeliveryArea(address);
  // One bouquet to the chosen address. The server quotes GHN again when the request is sent and keeps that fee.
  const feeQuote = useResource(
    () => quoteCustomShippingFee(address!.id),
    addressHasArea ? `custom-shipping-fee-${address!.id}` : null,
  );
  const shippingEstimate: ShippingEstimate = address === null ? { state: "no-address" }
    : !addressHasArea ? { state: "no-area" }
      // Loading first: a retry or a newly chosen address must not show the previous address's failure.
      : feeQuote.loading ? { state: "loading" }
        : feeQuote.error ? { state: "error", message: feeQuote.error.message }
          : !feeQuote.data ? { state: "loading" }
          : { state: "ready", fee: feeQuote.data.shippingFee };

  const today = shopToday();
  const slots = date ? openSlots(date) : [];
  const dateValid = !date || date >= today;
  const suspended = shopper === "suspended";
  const missing = [
    ...(suspended ? ["Tài khoản đang bị tạm khóa đặt hàng"] : []),
    ...(type === null ? ["Chọn kiểu cắm"] : []),
    ...(hasFlower ? [] : ["Chọn ít nhất một loại hoa"]),
    ...(chosen.length > MAX_LINES ? [`Chọn tối đa ${MAX_LINES} loại nguyên liệu`] : []),
    ...(addressId === null ? ["Thêm địa chỉ giao hàng"] : []),
    // No GHN area means no fee to charge; sending would ship the bouquet for free.
    ...(address !== null && !addressHasArea ? ["Chọn phường/xã cho địa chỉ giao hàng"] : []),
    ...(dateValid ? [] : ["Chọn ngày giao từ hôm nay trở đi"]),
    ...(shippingEstimate.state === "error" ? ["Chưa tính được phí giao hàng: bấm “Thử lại” ở dòng phí giao hàng"] : []),
  ];
  // Only a ready GHN quote gives a total to confirm; a failed quote offers a retry instead (plan 29 Nov, section 0).
  const canSubmit = missing.length === 0 && !submitting && shippingEstimate.state === "ready";
  const estimate = subtotal + (fee ?? 0) + shippingFeeOf(shippingEstimate);

  /** Names what the server refused, takes it off the bouquet, and shows the fresh lists. */
  function dropUnavailable(failure: ApiError) {
    const { arrangementTypeIds = [], materialIds = [] } = failure.details;
    setUnavailable([
      ...(options?.arrangementTypes ?? []).filter((candidate) => arrangementTypeIds.includes(candidate.id)).map((candidate) => `Kiểu cắm ${candidate.name}`),
      ...materialIds.flatMap((id) => (picks[id] ? [picks[id].name] : [])),
    ]);
    if (pickedTypeId && arrangementTypeIds.includes(pickedTypeId)) setTypeId(null);
    onRemoveMany(materialIds);
    data.reload();
    setMaterialsRefresh((count) => count + 1);
  }

  async function send() {
    // After a price answer the server's own total is what is confirmed, even while the page re-quotes GHN.
    const canSend = canSubmit || (priceChange !== null && missing.length === 0 && !submitting);
    if (!canSend || type === null || addressId === null) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await submitCustomOrder({
        arrangementTypeId: type.id,
        items: chosen.map((line) => ({ materialId: line.material.id, quantity: line.quantity })),
        note: note.trim() || undefined,
        addressId,
        deliveryDate: date || undefined,
        deliveryTimeSlot: date && slot ? slot : undefined,
        customerNote: customerNote.trim() || undefined,
        paymentMethod: "ONLINE",
        // What the dialog showed: the server's new price once it answered with one, else the page's total.
        expectedTotal: priceChange?.payableTotal ?? estimate,
      });
      router.push(`/account/orders/${order.id}`);
    } catch (cause) {
      const failure = asApiError(cause);
      if (failure.is("CHECKOUT_PRICE_CHANGED") && hasPrice(failure.details)) {
        // Nothing was created. Keep the dialog open on the new price and refresh what the page shows.
        const { currentSubtotal, shippingFee, payableTotal } = failure.details;
        setPriceChange({ currentSubtotal, shippingFee, payableTotal });
        feeQuote.reload();
        setMaterialsRefresh((count) => count + 1);
        setSubmitting(false);
        return;
      }
      if (failure.is("CUSTOM_CHOICE_UNAVAILABLE")) dropUnavailable(failure);
      else setError(failure.message);
      setPriceChange(null);
      setConfirming(false);
      setSubmitting(false);
    }
  }

  return {
    loadError: data.error,
    reload: data.reload,
    options,
    addresses,
    addressId,
    address,
    setAddressId,
    type,
    typeId: type?.id ?? null,
    setTypeId,
    ...materialQuantities,
    materialsRefresh,
    picked,
    chosen,
    note,
    setNote,
    customerNote,
    setCustomerNote,
    today,
    date,
    setDate,
    dateValid,
    slots,
    slot,
    setSlot,
    subtotal,
    fee,
    /** GHN's fee for the chosen address, fixed when the request is sent (0 for an address without a GHN area). */
    shippingEstimate,
    estimate,
    retryFee: feeQuote.reload,
    priceChange,
    missing,
    suspended,
    canSubmit,
    submitting,
    error,
    confirming,
    askToConfirm: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (canSubmit) setConfirming(true);
    },
    // Going back to the form drops the server price: the next confirm uses what the page then shows.
    closeConfirm: () => { setConfirming(false); setPriceChange(null); },
    send,
    unavailable,
    closeUnavailable: () => setUnavailable(null),
  };
}

/** The CHECKOUT_PRICE_CHANGED details carry the full new price. */
function hasPrice(details: Record<string, unknown>): details is Record<string, unknown> & CustomPriceChange {
  return ["currentSubtotal", "shippingFee", "payableTotal"].every((key) => typeof details[key] === "number");
}
