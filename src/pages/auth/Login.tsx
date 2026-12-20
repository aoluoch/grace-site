import { ArrowRight } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { Turnstile } from "../../components/Turnstile";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PasswordField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { checkEmail, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { safeNext, useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { Clock } from "lucide-react";

export default function Login() {
  usePageMeta("Sign in");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status } = useSession();
  const form = useAuthForm(
    ({ email, password }) => ({
      ...checkEmail(email),
      ...(password ? {} : { password: "Enter your password." }),
    }),
    ({ email, password }, captchaToken) =>
      supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken },
      }),
    () => navigate(next, { replace: true }),
  );

  if (status === "in") return <Navigate to={next} replace />;

  const staff = next.startsWith("/admin");
  return (
    <AuthPage
      eyebrow={staff ? "Staff workspace" : undefined}
      title={staff ? "Administration sign-in" : "Welcome back."}
      intro={
        staff
          ? "Sign in with an authorized Grace Arena account."
          : "Sign in for prayer, events, appointments and account services."
      }
    >
      {params.get("reason") === "idle" && (
        <Notice icon={Clock} title="You were signed out">
          We do this after a period without activity, to protect private records.
        </Notice>
      )}
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" {...form.field("email")} />
        <PasswordField label="Password" autoComplete="current-password" placeholder="Enter password" {...form.field("password")} />
        <Turnstile {...form.turnstile} />
        <FormProblem message={form.message} />
        <div>
          <Button type="submit" icon={ArrowRight} disabled={form.pending}>
            {form.pending ? "Signing in…" : "Sign in"}
          </Button>
        </div>
      </form>
      <div className="flex flex-wrap gap-4">
        <ButtonLink to="/signup" variant="text">Create account</ButtonLink>
        <ButtonLink to="/forgot-password" variant="text">Forgot password</ButtonLink>
      </div>
    </AuthPage>
  );
}
