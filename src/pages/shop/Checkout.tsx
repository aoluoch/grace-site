import { ArrowRight, Info, Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { COUNTIES, validateOrder } from "../../../supabase/functions/pay/validate.ts";
import { ContentError } from "../../components/ContentError";
import { FormProblem } from "../../components/Form";
import { OrderSummary } from "../../components/OrderSummary";
import { Turnstile } from "../../components/Turnstile";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Options, SelectField, TextArea, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useCartItems } from "../../hooks/useCartItems";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { TURNSTILE_SITE_KEY } from "../../lib/config";
import { focusFirstError } from "../../lib/focus";
import { type Errors, startPayment } from "../../lib/pay";
import { type DeliveryMethod, kes, quote } from "../../lib/price";
import { rows } from "../../lib/records";
import { useSession } from "../../lib/session";
import { variantLabel } from "../../lib/shop";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  street: string;
  city: string;
  county: string;
}

export default function Checkout() {
  usePageMeta("Checkout");
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const cart = useCartItems();
  const addresses = useLoad(`addresses:${user}`, () =>
    user ? rows<Address[]>(supabase.from("addresses").select("id, label, recipient, phone, street, city, county").order("created_at")) : Promise.resolve([]),
  );
  const [chosen, setChosen] = useState<Address | null>(null);
  const [method, setMethod] = useState<DeliveryMethod>("standard");
  const [details, setDetails] = useState<Record<string, string | boolean> | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  if (cart.isEmpty) return <Navigate to="/cart" replace />;
  if (cart.status === "error") return <Section><ContentError what="the checkout" /></Section>;
  if (!cart.settings || addresses.status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (cart.missing.length > 0 || cart.items.some(({ problem }) => problem)) return <Navigate to="/cart" replace />;

  const { settings, items, subtotal } = cart;
  if (!settings.shop_open) {
    return (
      <>
        <PageHeader eyebrow="Checkout" title="The shop opens soon." intro="We are not taking orders yet. Your cart will be kept on this device." />
        <Section><div><ButtonLink to="/shop">Back to the shop</ButtonLink></div></Section>
      </>
    );
  }

  const order = { ...details, method, items: items.map(({ variant, quantity }) => ({ variant_id: variant.id, quantity })) };
  const { total } = quote(subtotal, method, settings);

  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const found = validateOrder({ ...order, ...values }).errors;
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) {
      focusFirstError(form);
      return;
    }
    setDetails(values);
    setReviewing(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const pay = async () => {
    if (TURNSTILE_SITE_KEY && !token) return setMessage("Please wait for the security check to finish.");
    setPending(true);
    setMessage(null);
    const problem = await startPayment("order", order, token);
    if (!problem) return;
    setPending(false);
    setToken(null);
    setAttempt((value) => value + 1);
    setMessage(problem.message);
    setErrors(problem.errors);
    if (Object.keys(problem.errors).some((name) => name !== "items")) setReviewing(false);
  };

  const basket = (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map(({ variant, product, quantity, price }) => (
        <li key={variant.id} className="flex justify-between gap-4">
          <span>{[product.name, variantLabel(variant)].filter(Boolean).join(" · ")} × {quantity}</span>
          <span className="font-semibold whitespace-nowrap">{kes(price * quantity)}</span>
        </li>
      ))}
    </ul>
  );

  if (reviewing && details) {
    return (
      <>
        <PageHeader eyebrow="Checkout / Payment" title="Review and pay." intro="Paystack opens on its own secure page after you confirm." />
        <Section>
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-4">
              <Notice icon={Lock} title="Paystack checkout">
                Pay by card, M-Pesa or any other method Paystack offers. We never see those details.
              </Notice>
              <div className="rounded-lg border border-line p-5">{basket}</div>
              <div className="rounded-lg border border-line p-5 text-sm leading-[22px]">
                <h2 className="font-semibold">Deliver to</h2>
                <p className="text-muted">
                  {String(details.name)} · {String(details.phone)}<br />
                  {String(details.address)}, {String(details.city)}, {String(details.county)}
                </p>
              </div>
              <Turnstile action="order" attempt={attempt} onToken={setToken} />
              <FormProblem message={message} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={pay} icon={Lock} disabled={pending}>{pending ? "Opening Paystack…" : `Pay ${kes(total)}`}</Button>
                <Button variant="text" onClick={() => setReviewing(false)}>Edit delivery details</Button>
              </div>
            </div>
            <OrderSummary subtotal={subtotal} method={method} settings={settings} />
          </div>
        </Section>
      </>
    );
  }

  const field = (name: string) => ({ name, error: errors[name] });
  const value = (name: string, fallback = "") => String(details?.[name] ?? fallback);
  const express = settings.delivery_express;
  return (
    <section className="bg-ivory">
      <div className="container-page grid items-start gap-6 py-10 lg:grid-cols-[1fr_340px] lg:py-[46px]">
        <div className="flex flex-col gap-3.5">
          <p className="label-caps text-muted">Checkout / Contact and delivery</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[45px]">Checkout</h1>
          {!user && (
            <p className="text-sm text-muted">
              Have an account? <Link to="/login?next=/checkout" className="font-semibold text-navy underline underline-offset-4">Sign in</Link> to
              use a saved address and follow your order. You can also continue without one.
            </p>
          )}
          <form key={chosen?.id ?? "new"} onSubmit={review} noValidate className="flex flex-col gap-4 rounded-lg border border-line bg-white p-5 lg:p-6">
            {(addresses.data ?? []).length > 0 && (
              <SelectField label="Use a saved address" value={chosen?.id ?? ""} onChange={(e) => { setDetails(null); setChosen(addresses.data?.find(({ id }) => id === e.target.value) ?? null); }}>
                <option value="">Enter a new address</option>
                {addresses.data?.map(({ id, label, street }) => <option key={id} value={id}>{label} · {street}</option>)}
              </SelectField>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Full name" autoComplete="name" placeholder="Name on delivery" defaultValue={value("name", chosen?.recipient ?? String(session?.user.user_metadata.full_name ?? ""))} {...field("name")} />
              <TextField label="Email" type="email" autoComplete="email" placeholder="Email for receipt" defaultValue={value("email", session?.user.email ?? "")} {...field("email")} />
            </div>
            <TextField label="Phone" type="tel" autoComplete="tel" placeholder="Country code and phone number" defaultValue={value("phone", chosen?.phone)} {...field("phone")} />
            <TextField label="Delivery address" autoComplete="street-address" placeholder="Street and building" defaultValue={value("address", chosen?.street)} {...field("address")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="County" defaultValue={value("county", chosen?.county)} {...field("county")}>
                <option value="" disabled>Select county</option>
                <Options values={COUNTIES} />
              </SelectField>
              <TextField label="City or town" autoComplete="address-level2" placeholder="Delivery city" defaultValue={value("city", chosen?.city)} {...field("city")} />
            </div>
            <SelectField label="Delivery method" value={method} onChange={(e) => setMethod(e.target.value as DeliveryMethod)} error={errors.method}>
              <option value="standard">Standard · {quote(subtotal, "standard", settings).delivery === 0 ? "Free" : kes(settings.delivery_standard)}</option>
              {express !== null && <option value="express">Express · {kes(express)}</option>}
            </SelectField>
            <TextArea label="Delivery notes (optional)" rows={2} maxLength={500} defaultValue={value("notes")} {...field("notes")} />
            <FormProblem message={message} />
            <div><Button type="submit" icon={ArrowRight}>Review order</Button></div>
          </form>
        </div>
        <div className="flex flex-col gap-4">
          <OrderSummary subtotal={subtotal} method={method} settings={settings}>{basket}</OrderSummary>
          <Notice icon={Info} title="We hold your items for 30 minutes">Once you go to payment, they are reserved for you.</Notice>
        </div>
      </div>
    </section>
  );
}
