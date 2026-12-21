import { ArrowRight, Heart, Lock } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FUNDS, GIFT_MAX, GIFT_MIN, validateGift } from "../../supabase/functions/pay/validate.ts";
import { ContentError } from "../components/ContentError";
import { FormProblem } from "../components/Form";
import { Turnstile } from "../components/Turnstile";
import { Button, ButtonLink } from "../components/ui/Button";
import { Checkbox, Options, SelectField, TextField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { useLoad } from "../hooks/useLoad";
import { usePageMeta } from "../hooks/usePageMeta";
import { TURNSTILE_SITE_KEY } from "../lib/config";
import { focusFirstError } from "../lib/focus";
import { getMember, type Member } from "../lib/member";
import { type Errors, startPayment } from "../lib/pay";
import { kes } from "../lib/price";
import { storeSettings } from "../lib/shop";
import { readForm } from "../lib/submit";

const AMOUNTS = [500, 1000, 2000, 5000];

export default function GiveOnline() {
  usePageMeta("Give online", "Give securely to Grace Arena Ministries.");
  const [params] = useSearchParams();
  const settings = useLoad("store", storeSettings, { keep: true });
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [amount, setAmount] = useState("1000");
  const [gift, setGift] = useState<ReturnType<typeof validateGift>["gift"] | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    void getMember().then(setMember);
  }, []);

  if (settings.status === "error") return <Section><ContentError what="online giving" /></Section>;
  if (!settings.data || member === undefined) return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (!settings.data.giving_open) {
    return (
      <>
        <PageHeader eyebrow="Giving" title="Online giving opens soon." intro="Until then, please use one of our other ways to give." />
        <Section><div><ButtonLink to="/giving#how-to-give">See ways to give</ButtonLink></div></Section>
      </>
    );
  }

  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const result = validateGift({ ...readForm(form), amount: Number(amount) });
    setErrors(result.errors);
    setMessage(null);
    if (Object.keys(result.errors).length > 0) return focusFirstError(form);
    setGift(result.gift);
    setReviewing(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const pay = async () => {
    if (!gift) return;
    if (TURNSTILE_SITE_KEY && !token) return setMessage("Please wait for the security check to finish.");
    setPending(true);
    setMessage(null);
    const problem = await startPayment("gift", { ...gift }, token);
    if (!problem) return;
    setPending(false);
    setToken(null);
    setAttempt((value) => value + 1);
    setMessage(problem.message);
  };

  if (reviewing && gift) {
    return (
      <>
        <PageHeader eyebrow="Giving / Review" title="Review your gift." intro="Confirm the fund and amount before you continue." />
        <Section>
          <Notice icon={Heart} title={`${FUNDS[gift.fund]} · ${kes(gift.amount)}`}>
            One-time gift from {gift.name}. Your receipt goes to {gift.email}.
          </Notice>
          <Turnstile action="gift" attempt={attempt} onToken={setToken} />
          <FormProblem message={message} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={pay} icon={Lock} disabled={pending}>{pending ? "Opening Paystack…" : `Give ${kes(gift.amount)}`}</Button>
            <Button variant="outline" onClick={() => setReviewing(false)}>Edit gift</Button>
          </div>
        </Section>
      </>
    );
  }

  const field = (name: string) => ({ name, error: errors[name] });
  return (
    <section className="bg-ivory">
      <div className="container-page grid items-start gap-6 py-10 lg:grid-cols-[1fr_320px] lg:py-[46px]">
        <div className="flex flex-col gap-3.5">
          <p className="label-caps text-muted">Giving</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[45px]">Give online</h1>
          <p className="text-base leading-[23px] text-muted">Choose where your gift goes and an amount in Kenyan shillings.</p>
          <form onSubmit={review} noValidate className="mt-1 flex flex-col gap-4 rounded-lg border border-line bg-white p-5 lg:p-6">
            <SelectField label="Giving category" defaultValue={gift?.fund ?? params.get("fund") ?? "tithes_offerings"} {...field("fund")}>
              <Options values={FUNDS} />
            </SelectField>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested amounts">
              {AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={amount === String(value)}
                  onClick={() => setAmount(String(value))}
                  className={`min-h-11 rounded-[5px] border px-4 text-[13px] font-semibold ${amount === String(value) ? "border-navy bg-navy text-white" : "border-line"}`}
                >
                  {value.toLocaleString("en-KE")}
                </button>
              ))}
            </div>
            <TextField label="Amount (KES)" type="number" inputMode="numeric" min={GIFT_MIN} max={GIFT_MAX} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} {...field("amount")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" autoComplete="name" placeholder="Donor name" defaultValue={gift?.name ?? member?.name} {...field("name")} />
              <TextField label="Email" type="email" autoComplete="email" placeholder="Receipt email" defaultValue={gift?.email || member?.email} {...field("email")} />
            </div>
            <Checkbox label="Keep my name out of the ministry’s giving reports." defaultChecked={gift?.anonymous} {...field("anonymous")} />
            <FormProblem message={message} />
            <div><Button type="submit" icon={ArrowRight}>Review gift</Button></div>
          </form>
        </div>
        <Notice icon={Lock} title="Secure payment">
          You pay on Paystack’s own page. We never see your card details or M-Pesa PIN. This is a
          one-time gift and is separate from shop orders.
        </Notice>
      </div>
    </section>
  );
}
