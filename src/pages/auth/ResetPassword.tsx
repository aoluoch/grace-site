import { ArrowRight, Clock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { SuccessCard } from "../../components/SuccessCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PasswordField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { checkNewPassword, useAuthForm } from "../../hooks/useAuthForm";
import { useLoad } from "../../hooks/useLoad";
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

/**
 * Accounts with two-step sign-in (staff) must also give a code from their
 * authenticator app: Supabase refuses a password change from an email link alone.
 */
async function twoStepFactor(): Promise<string | null> {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!data || data.nextLevel !== "aal2" || data.currentLevel === "aal2") return null;
  const factors = await supabase.auth.mfa.listFactors();
  return factors.data?.totp[0]?.id ?? null;
}

/** Opened from the email link, which signs the member in for this one step. */
export default function ResetPassword() {
  usePageMeta("Choose a new password");
  const { status } = useSession();
  const [done, setDone] = useState(false);
  const factor = useLoad(`reset-two-step:${status}`, () => (status === "in" ? twoStepFactor() : Promise.resolve(null)));
  const factorId = factor.data ?? null;
  const form = useAuthForm(
    (values) => {
      const found = checkNewPassword(values);
      if (factorId && !/^\d{6}$/.test((values.code ?? "").replace(/\s/g, ""))) {
        found.code = "Enter the 6-digit code from your authenticator app.";
      }
      return found;
    },
    async ({ password, code = "" }) => {
      // The link may have run out while the page was open.
      if (!cameFromResetLink()) {
        return { error: { code: "session_not_found" } as never };
      }
      if (factorId) {
        const verified = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, "") });
        if (verified.error) return { error: { code: "mfa_verification_failed" } as never };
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
  if (status === "loading" || factor.status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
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
        {factorId && (
          <>
            <Notice icon={ShieldCheck} title="Your account uses two-step sign-in">
              For your security, also enter the code from your authenticator app.
            </Notice>
            <TextField
              label="Security code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              maxLength={7}
              hint="The code changes every 30 seconds."
              {...form.field("code")}
            />
          </>
        )}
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
