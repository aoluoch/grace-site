import { ArrowRight, Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { FormProblem } from "../components/Form";
import { SuccessCard } from "../components/SuccessCard";
import { Button, ButtonLink } from "../components/ui/Button";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { useLoad } from "../hooks/useLoad";
import { usePageMeta } from "../hooks/usePageMeta";
import { eventTime, longDate } from "../lib/events";
import { focusFirstError } from "../lib/focus";
import { call, rows, SLOT_COLUMNS, type SlotRow } from "../lib/records";
import { useSession } from "../lib/session";
import { MODE_LABEL } from "../lib/status";
import { type Errors, readForm } from "../lib/submit";
import { supabase } from "../lib/supabase";

const waiting = <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;

export default function BookAppointment() {
  const { slotId = "" } = useParams();
  usePageMeta("Review your appointment");
  const { status, session } = useSession();
  const slot = useLoad(`slot:${slotId}`, () =>
    rows<SlotRow | null>(
      supabase.from("appointment_slots").select(SLOT_COLUMNS).eq("id", slotId).maybeSingle(),
    ),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  if (status === "loading" || slot.status === "loading") return waiting;
  if (status === "out") {
    return <Navigate to={`/login?next=/spiritual-guidance/${encodeURIComponent(slotId)}`} replace />;
  }
  if (reference) {
    return (
      <SuccessCard
        eyebrow="Spiritual guidance"
        title="Appointment booked"
        body="Review your booking and manage it from your account."
        action={{ label: "Manage appointment", to: "/account/appointments" }}
        reference={reference}
      />
    );
  }
  const data = slot.data;
  if (!data || data.booked >= data.capacity || data.status !== "open") {
    return (
      <>
        <PageHeader
          eyebrow="Personal appointments"
          title="This time is no longer available"
          intro="Someone may have just booked it. Please choose another time."
        />
        <Section>
          <div>
            <ButtonLink to="/spiritual-guidance">See available times</ButtonLink>
          </div>
        </Section>
      </>
    );
  }

  const start = new Date(data.starts_at);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const found: Errors = {};
    if (!String(values.name).trim()) found.name = "Enter your name.";
    if (!/^\+?[\d\s()-]{7,32}$/.test(String(values.phone).trim())) found.phone = "Enter a valid phone number.";
    if (!values.contact) found.contact = "Please choose an option.";
    if (!values.consent) found.consent = "Please tick this to continue.";
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) {
      focusFirstError(form);
      return;
    }
    setPending(true);
    const result = await call<string>("book_appointment", { p_slot: slotId, p_details: values });
    setPending(false);
    if (result.error !== null) setMessage(result.error);
    else setReference(result.data);
  };
  const field = (name: string) => ({ name, error: errors[name] });

  return (
    <section className="bg-ivory">
      <div className="container-page grid items-start gap-6 py-10 lg:grid-cols-[1fr_320px] lg:py-[46px]">
        <div className="flex flex-col gap-3.5">
          <p className="label-caps text-muted">{data.type.name}</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[45px]">
            Review your appointment
          </h1>
          <p className="text-base leading-[23px] text-muted">
            {longDate(start)}, {eventTime(start)} · {MODE_LABEL[data.mode]}
          </p>
          <form onSubmit={submit} noValidate className="mt-1 flex flex-col gap-4 rounded-lg border border-line bg-white p-5 lg:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" autoComplete="name" maxLength={120} defaultValue={String(session?.user.user_metadata.full_name ?? "")} {...field("name")} />
              <TextField label="Email" value={session?.user.email ?? ""} readOnly hint="From your account" />
            </div>
            <TextField label="Phone" type="tel" autoComplete="tel" placeholder="Country code and phone number" {...field("phone")} />
            <SelectField label="Preferred communication" defaultValue="" {...field("contact")}>
              <option value="" disabled>Phone or email</option>
              <Options values={{ phone: "Phone", email: "Email" }} />
            </SelectField>
            <TextArea label="What would you like to discuss? (optional)" maxLength={2000} placeholder="Add a short description" {...field("topic")} />
            <Checkbox label="I consent to being contacted about my appointment." {...field("consent")} />
            <FormProblem message={message} />
            <div>
              <Button type="submit" icon={ArrowRight} disabled={pending}>
                {pending ? "Booking…" : "Confirm booking"}
              </Button>
            </div>
          </form>
        </div>
        <Notice icon={Lock} title="Appointments are private">
          Only authorized staff can open your details, and every time they are opened it is
          recorded.
        </Notice>
      </div>
    </section>
  );
}
