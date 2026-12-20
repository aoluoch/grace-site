import { ArrowRight, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { SuccessCard } from "../../components/SuccessCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PasswordField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { checkNewPassword, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cameFromResetLink, forgetResetLink, signOut, useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { toast } from "../../lib/toast";

/** What the email link brought with it, read once before anything clears it. */
const linkError = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  return params.get("error_code") ?? params.get("error");
})();

function Expired({ reason }: { reason: "expired" | "no-link" }) {
  return (
    <AuthPage
      eyebrow="Account security"
      title={reason === "expired" ? "This reset link has expired." : "Open the link from your email."}
      intro={
        reason === "expired"
          ? "Reset links work once, and only for 1 hour after they are sent. Ask for a new one below."
          : "To protect your account, a new password can only be chosen from a reset link we email to you."
      }
    >
      <div className="flex flex-wrap gap-2">
        <ButtonLink to="/forgot-password">Send a new link</ButtonLink>
        <ButtonLink to="/login" variant="outline">Sign in</ButtonLink>
      </div>
    </AuthPage>
  );
}

/** Opened from the email link, which signs the member in for this one step. */
export default function ResetPassword() {
  usePageMeta("Choose a new password");
  const { status } = useSession();
  const [done, setDone] = useState(false);
  const form = useAuthForm(
    checkNewPassword,
    async ({ password }) => {
      // The link may have run out while the page was open.
      if (!cameFromResetLink()) {
        return { error: { code: "session_not_found" } as never };
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) {
        forgetResetLink();
        // Anyone else using the old password is signed out everywhere.
        await signOut({ everywhere: true, quiet: true });
      }
      return { error };
    },
    () => {
      setDone(true);
      toast({ tone: "success", title: "Password updated", body: "Sign in with your new password. Other devices have been signed out." });
    },
  );

  useEffect(() => {
    if (linkError) {
      toast({
        id: "reset-expired",
        tone: "error",
        title: "This reset link has expired",
        body: "Reset links work once, for 1 hour. Request a new one to continue.",
      });
    }
  }, []);

  if (done) {
    return (
      <SuccessCard
        eyebrow="Account security"
        title="Password updated"
        body="Sign in with your new password to continue. For your safety, every device that used the old password has been signed out."
        action={{ label: "Sign in", to: "/login" }}
      />
    );
  }
  if (linkError) return <Expired reason="expired" />;
  if (status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (status === "out") return <Expired reason="expired" />;
  if (!cameFromResetLink()) return <Expired reason="no-link" />;
  return (
    <AuthPage title="Choose a new password." intro="Use a password you don’t use anywhere else.">
      <Notice icon={Clock} title="Finish within the hour">
        This page works for 1 hour after you open the link. After that, ask for a new one.
      </Notice>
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
