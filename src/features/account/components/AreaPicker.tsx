"use client";

import { useResource } from "@/lib/hooks/use-resource";
import { getProvinces, getWards } from "@/lib/services/shipping";
import type { AreaChoice } from "@/features/account/hooks/use-address-book";

const SELECT_CLASS = "rounded-lg border bg-white p-3 font-normal outline-none focus:border-primary disabled:bg-neutral-raised";

/**
 * Province → ward dropdowns from GHN's two-level address system (after the 01/07/2025 merger, no
 * district), through the backend. The ward list loads once a province is chosen; changing the
 * province clears the ward.
 */
export default function AreaPicker({
  value,
  messages,
  disabled,
  onChange,
}: {
  value: AreaChoice;
  messages: Partial<Record<keyof AreaChoice, string[]>>;
  disabled?: boolean;
  onChange: (next: AreaChoice) => void;
}) {
  const provinces = useResource(getProvinces, "ghn-provinces");
  const wards = useResource(
    () => getWards(value.provinceId as number),
    value.provinceId === null ? null : `ghn-wards-${value.provinceId}`,
  );
  const loadError = provinces.error ?? wards.error;

  return (
    <div className="flex flex-col gap-3">
      <AreaSelect
        name="provinceId"
        label="Tỉnh/Thành phố"
        value={value.provinceId === null ? "" : String(value.provinceId)}
        options={(provinces.data ?? []).map((p) => ({ value: String(p.id), label: p.name }))}
        loading={provinces.loading}
        disabled={disabled}
        messages={messages.provinceId}
        onChange={(next) => onChange({ provinceId: next === "" ? null : Number(next), wardId: null })}
      />
      <p className="-mt-2 text-sm text-text-secondary">Cửa hàng chỉ giao trong TP. Hồ Chí Minh.</p>
      <AreaSelect
        name="wardId"
        label="Phường/Xã"
        value={value.wardId === null ? "" : String(value.wardId)}
        options={(value.provinceId === null ? [] : wards.data ?? []).map((w) => ({ value: String(w.id), label: w.name }))}
        loading={wards.loading}
        disabled={disabled || value.provinceId === null}
        messages={messages.wardId}
        onChange={(next) => onChange({ ...value, wardId: next === "" ? null : Number(next) })}
      />
      {loadError && (
        <p role="alert" className="text-sm font-normal text-red-700">
          {loadError.message}{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => { provinces.reload(); wards.reload(); }}
          >
            Thử lại
          </button>
        </p>
      )}
    </div>
  );
}

function AreaSelect({
  name,
  label,
  value,
  options,
  loading,
  disabled,
  messages,
  onChange,
}: {
  name: keyof AreaChoice;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  loading: boolean;
  disabled?: boolean;
  messages?: string[];
  onChange: (value: string) => void;
}) {
  const invalid = Boolean(messages?.length);
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-text-secondary">
      {label}
      <select
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${name}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`${SELECT_CLASS} ${invalid ? "border-red-500" : "border-neutral-border"}`}
      >
        <option value="">{loading ? "Đang tải…" : `Chọn ${label.toLowerCase()}`}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      {invalid && (
        <div id={`${name}-error`} className="text-sm font-normal text-red-700">
          {messages?.map((message) => <p key={message}>{message}</p>)}
        </div>
      )}
    </label>
  );
}
