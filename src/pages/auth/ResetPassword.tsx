import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { SuccessCard } from "../../components/SuccessCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PasswordField } from "../../components/ui/Field";
import { checkNewPassword, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";

/** Opened from the email link, which signs the member in for this one step. */
export default function ResetPassword() {
  usePageMeta("Choose a new password");
  const { status } = useSession();
  const [done, setDone] = useState(false);
  const form = useAuthForm(
    checkNewPassword,
    async ({ password }) => {
      const { error } = await supabase.auth.updateUser({ password });
      // Anyone else using the old password is signed out everywhere.
      if (!error) await supabase.auth.signOut({ scope: "global" });
      return { error };
    },
    () => setDone(true),
  );

  if (done) {
    return (
      <SuccessCard
        eyebrow="Account security"
        title="Password updated"
        body="Sign in with your new password to continue."
        action={{ label: "Sign in", to: "/login" }}
      />
    );
  }
  if (status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (status === "out") {
    return (
      <AuthPage title="This link has expired." intro="Reset links work once and only for a short time.">
        <div>
          <ButtonLink to="/forgot-password">Send a new link</ButtonLink>
        </div>
      </AuthPage>
    );
  }
  return (
    <AuthPage title="Choose a new password." intro="Use a password you don’t use anywhere else.">
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordField label="New password" autoComplete="new-password" placeholder="At least 8 characters" {...form.field("password")} />
        <PasswordField label="Confirm password" autoComplete="new-password" placeholder="Re-enter password" {...form.field("confirm")} />
        <FormProblem message={form.message} />
        <div>
          <Button type="submit" icon={ArrowRight} disabled={form.pending}>
            {form.pending ? "Updating…" : "Update password"}
          </Button>
        </div>
      </form>
    </AuthPage>
  );
}
