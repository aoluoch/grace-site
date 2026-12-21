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
import { toast } from "../../lib/toast";
import { IDLE_FLAG } from "../../components/SessionGuard";
import { useState } from "react";
import { Clock } from "lucide-react";

export default function Login() {
  usePageMeta("Sign in");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { status } = useSession();
  // While a new sign-in decides where to go, the "already signed in" redirect waits.
  const [routing, setRouting] = useState(false);
  // Read once, so the note does not come back on the next visit.
  const [idle] = useState(() => {
    const flagged = sessionStorage.getItem(IDLE_FLAG) === "1";
    sessionStorage.removeItem(IDLE_FLAG);
    return flagged || params.get("reason") === "idle";
  });
  const form = useAuthForm(
    ({ email, password }) => ({
      ...checkEmail(email),
      ...(password ? {} : { password: "Enter your password." }),
    }),
    async ({ email, password }, captchaToken) => {
      setRouting(true);
      const result = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken },
      });
      if (result.error) setRouting(false);
      return result;
    },
    async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      const roles = user
        ? await supabase.from("staff_roles").select("role").eq("user_id", user.id)
        : null;
      const staff = (roles?.data?.length ?? 0) > 0;
      // Staff go straight to their workspace, unless they were heading somewhere specific.
      const destination = staff && next === "/account" ? "/admin" : next;
      const name = String(user?.user_metadata.full_name ?? "").split(" ")[0];
      toast({
        id: "signed-in",
        tone: "success",
        title: name ? `Welcome back, ${name}` : "You are signed in",
        body: destination.startsWith("/admin") ? "Enter the code from your authenticator app to open the staff workspace." : undefined,
      });
      navigate(destination, { replace: true });
    },
  );

  if (status === "in" && !routing) return <Navigate to={next} replace />;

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
      {idle && (
        <Notice icon={Clock} title="You were signed out">
          We sign you out after 30 minutes without activity, to keep your account safe. Sign in again to continue where you left off.
        </Notice>
      )}
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" {...form.field("email")} />
        <PasswordField label="Password" autoComplete="current-password" placeholder="Enter password" {...form.field("password")} />
        <Turnstile action="login" {...form.turnstile} />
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
