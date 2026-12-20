import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { GATHERINGS } from "../../../supabase/functions/submit/options.ts";
import { FormPage } from "../../components/Form";
import { Checkbox, Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function PlanVisit() {
  usePageMeta("Plan your visit", "Let Grace Arena Ministries know you are coming.");
  return (
    <FormPage
      form="visit"
      eyebrow="First-time visit"
      title="Plan your visit"
      intro="Tell us a little about yourself and choose the gathering you plan to attend."
      submitLabel="Send visit details"
      aside={
        <Notice icon={MapPin} title="Before you arrive">
          Check the{" "}
          <Link to="/locations" className="underline underline-offset-4">service times</Link>{" "}
          before making travel plans.
        </Notice>
      }
      success={{
        eyebrow: "First-time visit",
        title: "Visit details received",
        body: "The welcome team can use your details to help you prepare for your visit.",
        action: { label: "See service information", to: "/locations" },
      }}
    >
      {(field, member) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" autoComplete="name" placeholder="Your name" defaultValue={member?.name} {...field("name")} />
            <TextField label="Email address" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
          </div>
          <SelectField label="Gathering" defaultValue="" {...field("category")}>
            <option value="" disabled>Select a gathering</option>
            <Options values={GATHERINGS} />
          </SelectField>
          <TextField label="Phone (optional)" type="tel" autoComplete="tel" placeholder="Country code and phone number" {...field("phone")} />
          <Checkbox label="I agree to be contacted about this visit." {...field("consent")} />
        </>
      )}
    </FormPage>
  );
}
