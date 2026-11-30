import type { PaymentMethod } from "@/lib/services/orders";

const OPTIONS: { value: PaymentMethod; label: string; hint: string; icon: string }[] = [
  { value: "COD", label: "Thanh toán khi nhận hàng (COD)", hint: "Trả tiền mặt khi nhận hoa.", icon: "payments" },
  {
    value: "ONLINE",
    label: "Thanh toán trực tuyến (mô phỏng)",
    hint: "Người nhận không phải trả tiền khi giao. Cổng thanh toán là mô phỏng, không trừ tiền thật.",
    icon: "credit_card",
  },
];

/**
 * The payment choices at checkout. `codDisabled` greys COD out (a gift: the recipient pays nothing,
 * plan 29 Nov, section 1) and says why.
 */
export default function PaymentMethodChoice({ value, onChange, disabled, codDisabled, name = "payment-method" }: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
  codDisabled?: boolean;
  name?: string;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" disabled={disabled}>
      <legend className="sr-only">Phương thức thanh toán</legend>
      {OPTIONS.map((option) => {
        const off = option.value === "COD" && codDisabled;
        return (
          <label
            key={option.value}
            className={`flex items-start gap-3 rounded-xl border p-3 ${off ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${value === option.value ? "border-primary bg-neutral-surface" : "border-neutral-border bg-white"}`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={off}
              onChange={() => onChange(option.value)}
              className="mt-1 accent-[var(--color-primary)]"
            />
            <span className="material-symbols-outlined text-text-secondary" aria-hidden="true">{option.icon}</span>
            <span className="min-w-0">
              <span className="block font-sans text-[16px] font-bold text-text-primary">{option.label}</span>
              <span className="block font-sans text-body-sm text-text-secondary">
                {off ? "Không dùng được cho đơn gửi tặng: người nhận không trả tiền." : option.hint}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
