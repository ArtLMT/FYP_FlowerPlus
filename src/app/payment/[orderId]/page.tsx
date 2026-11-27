import PaymentGateway from "@/features/payment/PaymentGateway";

/** Simulated payment gateway — /payment/[orderId]. Signed-in customers only; no real money moves. */
export default async function PaymentPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <PaymentGateway orderId={orderId} />;
}
