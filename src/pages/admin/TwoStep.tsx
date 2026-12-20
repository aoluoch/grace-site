import { ArrowRight, KeyRound, Lock, ShieldCheck, Smartphone } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { FormProblem } from "../../components/Form";
import { Logo } from "../../components/Logo";
import { Loaded } from "../../components/Workspace";
import { Button } from "../../components/ui/Button";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { signOut, useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { toast } from "../../lib/toast";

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

function Setup({ qr, secret }: { qr: string; secret: string }) {
  const steps = [
    "Install an authenticator app, such as Google Authenticator or Microsoft Authenticator.",
    "In the app, add an account and scan this code.",
    "Type the 6-digit code the app shows below.",
  ];
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-2 text-left text-sm leading-[21px] text-muted">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{index + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <img src={qr} alt="Code to scan with your authenticator app" width={176} height={176} className="mx-auto size-44 rounded-lg border border-line bg-white p-2" />
      <p className="text-center text-xs leading-[18px] text-muted">
        Can’t scan it? Enter this key in the app instead:
        <code className="mt-1 block rounded-[5px] bg-mist px-2 py-1.5 font-mono text-[13px] font-semibold tracking-wide break-all text-navy">{secret}</code>
      </p>
    </div>
  );
}

export function TwoStep({ onVerified }: { onVerified: () => void }) {
  usePageMeta("Security code");
  const { session } = useSession();
  const factor = useLoad("two-step", prepareFactor);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const verify = async (factorId: string, value: string) => {
    if (!/^\d{6}$/.test(value)) {
      setMessage("Enter all 6 digits from your authenticator app.");
      input.current?.focus();
      return;
    }
    setPending(true);
    setMessage(null);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: value });
    setPending(false);
    if (error) {
      setCode("");
      setMessage("That code didn’t work. Codes change every 30 seconds, so wait for the next one and try again.");
      input.current?.focus();
      return;
    }
    toast({ tone: "success", title: "Identity confirmed", body: "Welcome to the staff workspace." });
    onVerified();
  };

  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-mist px-4 py-10">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-5">
        <Logo />
        <section aria-labelledby="two-step-title" className="flex w-full flex-col gap-5 rounded-xl border border-line bg-white p-6 text-center shadow-[0_12px_40px_rgba(20,36,60,0.08)] sm:p-8">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-soft-gold text-navy">
            <ShieldCheck size={28} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-2">
            <p className="label-caps text-muted">Staff workspace · Step 2 of 2</p>
            <h1 id="two-step-title" className="font-serif text-[30px] leading-[1.15] tracking-display">
              Enter your security code
            </h1>
            <p className="text-sm leading-[21px] text-muted">
              Your password was correct. Now open your authenticator app and enter the 6-digit code shown for Grace Arena.
            </p>
          </div>
          <Loaded state={factor} what="two-step sign-in">
            {({ id, setup }) => (
              <>
                {setup && <Setup qr={setup.qr} secret={setup.secret} />}
                <form
                  noValidate
                  className="flex flex-col gap-3 text-left"
                  onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    void verify(id, code);
                  }}
                >
                  <label htmlFor="two-step-code" className="text-left text-[13px] font-semibold">
                    6-digit security code
                  </label>
                  <input
                    ref={input}
                    id="two-step-code"
                    name="code"
                    value={code}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
                      setCode(digits);
                      setMessage(null);
                      // Checks the code as soon as it is complete.
                      if (digits.length === 6 && !pending) void verify(id, digits);
                    }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={8}
                    placeholder="000000"
                    aria-describedby="two-step-help"
                    aria-invalid={message ? true : undefined}
                    disabled={pending}
                    className={`h-16 w-full rounded-lg border-2 bg-ivory text-center font-mono text-[32px] font-semibold tracking-[0.45em] text-navy placeholder:text-line focus:border-navy focus:bg-white focus:outline-none disabled:opacity-60 ${message ? "border-danger" : "border-line"}`}
                  />
                  <p id="two-step-help" className="flex items-center justify-center gap-1.5 text-xs text-muted">
                    <Smartphone size={14} aria-hidden="true" /> The code changes every 30 seconds.
                  </p>
                  <FormProblem message={message} />
                  <Button type="submit" icon={ArrowRight} disabled={pending}>
                    {pending ? "Checking…" : "Verify and continue"}
                  </Button>
                </form>
              </>
            )}
          </Loaded>
          <div className="flex flex-col gap-2 border-t border-line pt-4 text-left text-xs leading-[18px] text-muted">
            <p className="flex gap-2">
              <Lock size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              Staff can see private records, so a code from your phone is needed as well as your password.
            </p>
            <p className="flex gap-2">
              <KeyRound size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              Lost your phone or changed it? Contact a super admin before you sign in again.
            </p>
          </div>
        </section>
        <p className="text-center text-[13px] text-muted">
          Signed in as <span className="font-semibold text-navy">{session?.user.email}</span>.{" "}
          <button type="button" onClick={() => signOut()} className="font-semibold text-navy underline underline-offset-4">
            Not you? Sign out
          </button>
        </p>
      </div>
    </main>
  );
}
