import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useFeedbackToast } from "@/lib/hooks/use-feedback-toast";
import { useCountdown } from "@/lib/hooks/use-countdown";
import { resendOtp, verifyEmail } from "@/lib/services/auth";
import { useCart } from "@/features/cart/cart-provider";
import { nextFromUrl } from "@/features/auth/return-after-login";

const RESEND_SECONDS = 59;

/** /login/otp: verify the six-digit code sent after registration, or ask for a new one. */
export function useEmailVerification() {
  const router = useRouter();
  const { refresh: refreshCart } = useCart();
  const { busy, error, setError, run } = useAsyncAction();
  useFeedbackToast("error", error);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resendSeconds, startResendCountdown] = useCountdown(RESEND_SECONDS);

  // The address comes from ?email=…, which only exists in the browser. After a sign-in refused as
  // unverified (?unverified=1) no code was just sent, so "Gửi lại mã" is available at once.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    Promise.resolve().then(() => {
      setEmail(params.get("email") ?? "");
      if (params.get("unverified") === "1") startResendCountdown(0);
    });
  }, [startResendCountdown]);

  function verify() {
    if (code.length !== 6 || !email) return setError("Vui lòng nhập đủ sáu chữ số.");
    return run(async () => {
      await verifyEmail(email, code);
      await refreshCart();
      router.replace(nextFromUrl() ?? "/account");
      router.refresh();
    });
  }

  const resend = () => run(async () => {
    await resendOtp(email);
    startResendCountdown(RESEND_SECONDS);
  });

  return {
    email,
    setCode,
    busy,
    resendSeconds,
    countdown: `0:${String(resendSeconds).padStart(2, "0")}`,
    verify,
    resend,
  };
}
