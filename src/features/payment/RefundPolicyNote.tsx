import Link from "next/link";

/** Short refund terms shown on the payment page and on online-paid order details. */
export default function RefundPolicyNote({ className }: { className?: string }) {
  return (
    <div className={`rounded-lg bg-red-50/60 px-4 py-3 font-sans text-body-sm text-text-secondary${className ? ` ${className}` : ""}`}>
      <p className="m-0 font-bold text-text-primary">Chính sách hoàn tiền</p>
      <p className="m-0 mt-2">
        Hủy trước khi cửa hàng bắt đầu chuẩn bị: hoàn 100% số tiền đã thanh toán. Sau đó không thể hủy. Giao hàng thất bại do cửa hàng hoặc đơn vị vận chuyển: hoàn 100%; do bạn từ chối nhận, không liên lạc được hoặc sai địa chỉ: không hoàn tiền.
      </p>
      <Link href="/policies/orders" target="_blank" className="mt-2 inline-block font-bold text-primary underline">Xem đầy đủ chính sách</Link>
    </div>
  );
}
