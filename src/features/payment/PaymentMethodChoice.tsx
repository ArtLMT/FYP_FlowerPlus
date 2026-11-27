import type { PaymentMethod } from "@/lib/services/orders";

const OPTIONS: { value: PaymentMethod; label: string; hint: string; icon: string }[] = [
  { value: "COD", label: "Thanh toán khi nhận hàng (COD)", hint: "Trả tiền mặt khi nhận hoa.", icon: "payments" },
  {
    value: "ONLINE",
    label: "Thanh toán trực tuyến (mô phỏng)",
    hint: "Cổng thanh toán chỉ là mô phỏng của đồ án, không trừ tiền thật. Người nhận không phải trả tiền khi giao.",
    icon: "credit_card",
  },
];

/** The two payment choices at checkout and when sending a custom request. */
export default function PaymentMethodChoice({ value, onChange, disabled, name = "payment-method" }: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
  name?: string;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" disabled={disabled}>
      <legend className="sr-only">Phương thức thanh toán</legend>
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${value === option.value ? "border-primary bg-neutral-surface" : "border-neutral-border bg-white"}`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-1 accent-[var(--color-primary)]"
          />
          <span className="material-symbols-outlined text-text-secondary" aria-hidden="true">{option.icon}</span>
          <span className="min-w-0">
            <span className="block font-sans text-[16px] font-bold text-text-primary">{option.label}</span>
            <span className="block font-sans text-body-sm text-text-secondary">{option.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
