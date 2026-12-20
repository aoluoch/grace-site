import { ArrowRight, Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { FormProblem } from "../../components/Form";
import { Loaded } from "../../components/Workspace";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { supabase } from "../../lib/supabase";

interface Factor {
  id: string;
  /** Present only while setting up for the first time. */
  setup?: { qr: string; secret: string };
}

/** The verified authenticator app, or a new one ready to be scanned. */
async function prepareFactor(): Promise<Factor> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  const verified = data.totp[0];
  if (verified) return { id: verified.id };

  // Clears set-ups that were started but never finished.
  for (const factor of data.all.filter(({ status }) => status === "unverified")) {
    await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }
  const enrolled = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Grace Arena ${new Date().toISOString().slice(0, 19)}`,
  });
  if (enrolled.error) throw enrolled.error;
  const { id, totp } = enrolled.data;
  return { id, setup: { qr: totp.qr_code, secret: totp.secret } };
}

export function TwoStep({ onVerified }: { onVerified: () => void }) {
  usePageMeta("Two-step sign-in");
  const factor = useLoad("two-step", prepareFactor);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const verify = async (event: FormEvent<HTMLFormElement>, factorId: string) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) {
      setMessage("Enter the 6-digit code from your app.");
      return;
    }
    setPending(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    setPending(false);
    if (error) setMessage("That code didn’t work. Wait for a new one and try again.");
    else onVerified();
  };

  return (
    <section className="min-h-screen bg-ivory">
      <div className="container-page grid items-start gap-6 py-10 lg:grid-cols-[1fr_320px] lg:py-[46px]">
        <div className="flex flex-col gap-3.5">
          <p className="label-caps text-muted">Staff workspace</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[45px]">
            Two-step sign-in
          </h1>
          <div className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5 lg:p-6">
            <Loaded state={factor} what="two-step sign-in">
              {({ id, setup }) => (
                <>
                  {setup && (
                    <div className="flex flex-col gap-4">
                      <p className="text-base leading-[23px] text-muted">
                        Scan this with an authenticator app, such as Google Authenticator or
                        Microsoft Authenticator. You only do this once.
                      </p>
                      <img src={setup.qr} alt="Code to scan with your authenticator app" width={200} height={200} className="size-[200px]" />
                      <p className="text-sm text-muted">
                        Can’t scan it? Type this key into the app:{" "}
                        <code className="font-semibold break-all text-navy">{setup.secret}</code>
                      </p>
                    </div>
                  )}
                  <form onSubmit={(event) => verify(event, id)} noValidate className="flex flex-col gap-4">
                    <TextField label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000" />
                    <FormProblem message={message} />
                    <div>
                      <Button type="submit" icon={ArrowRight} disabled={pending}>
                        {pending ? "Checking…" : "Continue"}
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </Loaded>
          </div>
          <div>
            <Button variant="text" onClick={() => supabase.auth.signOut({ scope: "local" })}>
              Sign out
            </Button>
          </div>
        </div>
        <Notice icon={Lock} title="Why we ask">
          Staff can see private records. A code from your phone keeps them safe even if someone
          learns your password.
        </Notice>
      </div>
    </section>
  );
}
