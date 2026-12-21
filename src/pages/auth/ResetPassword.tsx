import { ArrowRight, Clock, ShieldCheck } from "lucide-react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { AuthPage } from "../../components/AuthPage";
import { FormProblem } from "../../components/Form";
import { SuccessCard } from "../../components/SuccessCard";
import { Button, ButtonLink } from "../../components/ui/Button";
import { PasswordField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { checkNewPassword, useAuthForm } from "../../hooks/useAuthForm";
import { usePageMeta } from "../../hooks/usePageMeta";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "../../lib/config";
import { forgetResetToken, resetToken } from "../../lib/resetLink";
import { OLD_RESET_LINK } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { toast } from "../../lib/toast";

/** What the email link brought with it, read once before anything clears it. */
const linkError = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  return params.get("error_code") ?? params.get("error") ?? (sessionStorage.getItem(OLD_RESET_LINK) ? "old_link" : null);
})();
sessionStorage.removeItem(OLD_RESET_LINK);

/**
 * A separate connection that lives only in this page's memory. Checking the
 * reset link signs in here alone, so the rest of the site never sees a
 * session, nothing is saved in the browser, and leaving the page forgets it.
 */
const resetClient = (): SupabaseClient =>
  createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "grace-reset" },
  });

/** Errors from checking the link that mean it can no longer be used. */
const SPENT = ["otp_expired", "otp_disabled", "invalid_token", "flow_state_expired", "flow_state_not_found"];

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

/** Opened from the email link. Nobody is signed in until the new password is saved, and not after. */
export default function ResetPassword() {
  usePageMeta("Choose a new password");
  const [done, setDone] = useState(false);
  const [spent, setSpent] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [token] = useState(resetToken);
  const client = useRef<SupabaseClient | null>(null);

  // Leaving before finishing ends the one-step session the link opened.
  useEffect(() => () => {
    if (client.current) void client.current.auth.signOut({ scope: "local" });
  }, []);

  const form = useAuthForm(
    (values) => {
      const found = checkNewPassword(values);
      if (needsCode && !/^\d{6}$/.test((values.code ?? "").replace(/\s/g, ""))) {
        found.code = "Enter the 6-digit code from your authenticator app.";
      }
      return found;
    },
    async ({ password, code = "" }) => {
      if (!token) return { error: { code: "session_not_found" } as never };
      // The link is used now, once, and only inside this page.
      if (!client.current) {
        const reset = resetClient();
        const { error } = await reset.auth.verifyOtp({ token_hash: token, type: "recovery" });
        if (error) {
          forgetResetToken();
          if (SPENT.includes(error.code ?? "") || error.status === 403) setSpent(true);
          return { error };
        }
        client.current = reset;
      }
      const reset = client.current;
      // Accounts with two-step sign-in also need a code from their authenticator app.
      const level = await reset.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level.data?.nextLevel === "aal2" && level.data.currentLevel !== "aal2") {
        if (!needsCode) {
          setNeedsCode(true);
          return { error: { code: "mfa_code_required" } as never };
        }
        const factorId = (await reset.auth.mfa.listFactors()).data?.totp[0]?.id;
        if (!factorId) return { error: { code: "mfa_verification_failed" } as never };
        const verified = await reset.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, "") });
        if (verified.error) return { error: { code: "mfa_verification_failed" } as never };
      }
      const { error } = await reset.auth.updateUser({ password });
      if (error) return { error };
      // Everyone using the old password, and this one-step session, is signed out.
      await reset.auth.signOut({ scope: "global" });
      client.current = null;
      // If this browser was already signed in, that session has just ended too.
      await supabase.auth.signOut({ scope: "local" });
      forgetResetToken();
      return { error: null };
    },
    () => {
      setDone(true);
      toast({ tone: "success", title: "Password updated", body: "Sign in with your new password. Every device has been signed out." });
    },
  );

  useEffect(() => {
    if (linkError) {
      toast({
        id: "reset-expired",
        tone: "error",
        title: linkError === "old_link" ? "Please use a new reset link" : "This reset link has expired",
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
  if (linkError || spent) return <Expired reason="expired" />;
  if (!token) return <Expired reason="no-link" />;
  return (
    <AuthPage title="Choose a new password." intro="Use a password you don’t use anywhere else.">
      <Notice icon={Clock} title="You are not signed in yet">
        Your reset link is checked when you save. Links work once, for 1 hour after they were sent.
      </Notice>
      <form onSubmit={form.onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordField label="New password" autoComplete="new-password" placeholder="At least 8 characters" {...form.field("password")} />
        <PasswordField label="Confirm password" autoComplete="new-password" placeholder="Re-enter password" {...form.field("confirm")} />
        {needsCode && (
          <>
            <Notice icon={ShieldCheck} title="Your account uses two-step sign-in">
              To finish, enter the code from your authenticator app.
            </Notice>
            <TextField
              label="Security code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              maxLength={7}
              autoFocus
              hint="The code changes every 30 seconds."
              {...form.field("code")}
            />
          </>
        )}
        <FormProblem message={form.message} />
        <div>
          <Button type="submit" icon={ArrowRight} disabled={form.pending}>
            {form.pending ? "Updating…" : needsCode ? "Confirm and update password" : "Update password"}
          </Button>
        </div>
      </form>
    </AuthPage>
  );
}
