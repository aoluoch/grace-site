import { ArrowRight, CircleAlert } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { focusFirstError } from "../lib/focus";
import { getMember, type Member } from "../lib/member";
import { check, type Errors, type Form as FormName, readForm, submit } from "../lib/submit";
import { BOT_CHECK_MESSAGE, TURNSTILE_SITE_KEY } from "../lib/config";
import { SuccessCard, type SuccessContent } from "./SuccessCard";
import { Turnstile } from "./Turnstile";
import { Button } from "./ui/Button";

/** Props for a named field: its name and any error to show. */
export type FieldProps = (name: string) => { name: string; error?: string };

export function FormProblem({ message }: { message: string | null }) {
  return (
    <div role="alert" className="empty:hidden">
      {message && (
        <p className="flex items-start gap-2.5 rounded-md border border-danger px-3.5 py-3 text-[13px] leading-[19px] text-danger">
          <CircleAlert size={18} className="shrink-0" aria-hidden="true" />
          {message}
        </p>
      )}
    </div>
  );
}

export function PublicForm({
  form,
  submitLabel,
  extra,
  onSent,
  children,
}: {
  form: FormName;
  submitLabel: string;
  /** Values the visitor does not type, such as the event. */
  extra?: Record<string, string>;
  onSent: (reference: string | null) => void;
  children: (field: FieldProps) => ReactNode;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const values = { ...readForm(element), ...extra };
    // Fields first, so nobody passes the security check only to be sent back.
    const found = check(form, values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage("Please check the highlighted fields.");
      focusFirstError(element);
      return;
    }
    if (TURNSTILE_SITE_KEY && !token) {
      setMessage(BOT_CHECK_MESSAGE);
      return;
    }
    setPending(true);
    setMessage(null);
    const outcome = await submit(form, values, token);
    setPending(false);
    if (outcome.ok) {
      onSent(outcome.reference);
      return;
    }
    setErrors(outcome.errors);
    setMessage(outcome.message);
    setToken(null);
    setAttempt((value) => value + 1);
    focusFirstError(element);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {children((name) => ({ name, error: errors[name] }))}
      {/* Hidden from people. Automated spam tends to fill it in. */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Turnstile action={form} attempt={attempt} onToken={setToken} />
      <FormProblem message={message} />
      <div>
        <Button type="submit" icon={ArrowRight} disabled={pending}>
          {pending ? "Sending…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** A full form page from the design: heading, form card, side note, success. */
export function FormPage({
  eyebrow,
  title,
  intro,
  aside,
  success,
  children,
  ...form
}: {
  eyebrow: string;
  title: string;
  intro: string;
  aside: ReactNode;
  success: SuccessContent;
  form: FormName;
  submitLabel: string;
  extra?: Record<string, string>;
  children: (field: FieldProps, member: Member | null) => ReactNode;
}) {
  const [sent, setSent] = useState<{ reference: string | null } | null>(null);
  // Undefined until we know who is here, so details are filled in from the start.
  const [member, setMember] = useState<Member | null | undefined>(undefined);

  useEffect(() => {
    void getMember().then(setMember);
  }, []);

  if (sent) return <SuccessCard {...success} reference={sent.reference} />;

  return (
    <section className="bg-ivory">
      <div className="container-page grid items-start gap-6 py-10 lg:grid-cols-[1fr_320px] lg:py-[46px]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <p className="label-caps text-muted">{eyebrow}</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[45px]">
            {title}
          </h1>
          <p className="text-base leading-[23px] text-muted">{intro}</p>
          <div className="mt-1 rounded-lg border border-line bg-white p-5 lg:p-6">
            {member === undefined ? (
              <div className="h-80 animate-pulse rounded-md bg-mist" aria-busy="true" />
            ) : (
              <PublicForm {...form} onSent={(reference) => setSent({ reference })}>
                {(field) => children(field, member)}
              </PublicForm>
            )}
          </div>
        </div>
        <aside className="flex flex-col gap-3">{aside}</aside>
      </div>
    </section>
  );
}
