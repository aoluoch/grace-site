import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { toast } from "../../lib/toast";
import { SuccessCard } from "../../components/SuccessCard";
import { Turnstile } from "../../components/Turnstile";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, PasswordField, TextField } from "../../components/ui/Field";
import { checkEmail, checkNewPassword, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useSession } from "../../lib/session";
import { alreadyRegistered } from "../../lib/signup";
import { supabase } from "../../lib/supabase";

export default function Signup() {
  usePageMeta("Create account");
  const [sent, setSent] = useState(false);
  const { status } = useSession();
  const form = useAuthForm(
    (values) => ({
      ...(values.name.trim() ? {} : { name: "Enter your name." }),
      ...checkEmail(values.email),
      ...checkNewPassword(values),
      ...(values.terms === "true" ? {} : { terms: "Please tick this to continue." }),
    }),
    async ({ name, email, password }, captchaToken) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          captchaToken,
          data: { full_name: name.trim() },
          emailRedirectTo: `${window.location.origin}/account`,
        },
      });
      if (error) return { error };
      // No second account is made for a known email, so say so instead of "check your inbox".
      if (alreadyRegistered(data.user)) return { error: { code: "user_already_exists" } };
      return { error: null };
    },
    () => {
      setSent(true);
      toast({ tone: "success", title: "Account created", body: "Open the link we emailed you to confirm your address, then sign in." });
    },
  );

  if (status === "in") return <Navigate to="/account" replace />;
  if (sent) {
    return (
      <SuccessCard
        eyebrow="Account security"
        title="Check your inbox"
        body="Open the link we sent to confirm your email address. If nothing arrives in a few minutes, check your spam folder."
        action={{ label: "Return to sign in", to: "/login" }}
      />
    );
  }

  return (
    <AuthPage title="Create your account." intro="Use one account across Grace Arena Ministries.">
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Full name" autoComplete="name" maxLength={120} placeholder="Your name" {...form.field("name")} />
        <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" {...form.field("email")} />
        <PasswordField label="Password" autoComplete="new-password" placeholder="At least 8 characters" {...form.field("password")} />
        <PasswordField label="Confirm password" autoComplete="new-password" placeholder="Re-enter password" {...form.field("confirm")} />
        <Checkbox
          {...form.field("terms")}
          label={
            <>
              I accept the{" "}
              <Link to="/terms" className="underline underline-offset-4">terms</Link> and have read the{" "}
              <Link to="/privacy-policy" className="underline underline-offset-4">privacy policy</Link>.
            </>
          }
        />
        <Turnstile action="signup" {...form.turnstile} />
        <FormProblem message={form.message} />
        {form.code === "user_already_exists" && (
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/login" variant="outline">Sign in</ButtonLink>
            <ButtonLink to="/forgot-password" variant="text">Reset password</ButtonLink>
          </div>
        )}
        <div>
          <Button type="submit" icon={ArrowRight} disabled={form.pending}>
            {form.pending ? "Creating account…" : "Create account"}
          </Button>
        </div>
      </form>
      <div>
        <ButtonLink to="/login" variant="text">Sign in</ButtonLink>
      </div>
    </AuthPage>
  );
}
