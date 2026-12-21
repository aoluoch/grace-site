import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { SuccessCard } from "../../components/SuccessCard";
import { Turnstile } from "../../components/Turnstile";
import { Button, ButtonLink } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Field";
import { checkEmail, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { supabase } from "../../lib/supabase";
import { toast } from "../../lib/toast";

export default function ForgotPassword() {
  usePageMeta("Reset your password");
  const [sent, setSent] = useState(false);
  const form = useAuthForm(
    ({ email }) => checkEmail(email),
    ({ email }, captchaToken) =>
      supabase.auth.resetPasswordForEmail(email.trim(), {
        captchaToken,
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    () => {
      setSent(true);
      toast({ tone: "success", title: "Check your email", body: "If an account uses that address, a reset link is on its way. It works once, for 1 hour." });
    },
  );

  if (sent) {
    return (
      <SuccessCard
        eyebrow="Account security"
        title="Check your inbox"
        body="If an account uses that address, an email will arrive with a reset link. The link works once, for 1 hour. Check your spam folder if it doesn’t arrive within a few minutes."
        action={{ label: "Return to sign in", to: "/login" }}
      />
    );
  }
  return (
    <AuthPage title="Reset your password." intro="We’ll send a reset link if an account matches your email.">
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" {...form.field("email")} />
        <Turnstile action="forgot_password" {...form.turnstile} />
        <FormProblem message={form.message} />
        <div>
          <Button type="submit" icon={ArrowRight} disabled={form.pending}>
            {form.pending ? "Sending…" : "Send reset link"}
          </Button>
        </div>
      </form>
      <div>
        <ButtonLink to="/login" variant="text">Sign in</ButtonLink>
      </div>
    </AuthPage>
  );
}
