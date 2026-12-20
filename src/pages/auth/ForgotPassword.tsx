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
    () => setSent(true),
  );

  if (sent) {
    return (
      <SuccessCard
        eyebrow="Account security"
        title="Check your inbox"
        body="If an account uses that address, an email will arrive with the next step."
        action={{ label: "Return to sign in", to: "/login" }}
      />
    );
  }
  return (
    <AuthPage title="Reset your password." intro="We’ll send a reset link if an account matches your email.">
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" {...form.field("email")} />
        <Turnstile {...form.turnstile} />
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
