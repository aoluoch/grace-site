import { Info, MapPin, Phone } from "lucide-react";
import { COUNSELLING_TYPES, MEETING } from "../../supabase/functions/submit/options.ts";
import { FormPage } from "../components/Form";
import { Checkbox, Options, SelectField, TextField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { usePageMeta } from "../hooks/usePageMeta";
import { CARE_PHONES, telHref } from "../lib/siteContent";

export default function Counselling() {
  usePageMeta("Counselling and professional help", "Reach the Grace Arena professional care team for confidential support.");
  return (
    <FormPage
      form="counselling"
      eyebrow="Professional help"
      title="Request counselling"
      intro="Choose the kind of support you need and tell us when you are available."
      submitLabel="Request appointment"
      aside={
        <>
          <Notice icon={Phone} title="Call the professional care team">
            {CARE_PHONES.map((phone) => (
              <a key={phone} href={telHref(phone)} className="block py-1 font-semibold text-navy underline-offset-4 hover:underline">
                {phone}
              </a>
            ))}
          </Notice>
          <Notice icon={MapPin} title="Information Desk">
            Speak privately with our team after service.
          </Notice>
          <Notice icon={Info} title="This is not an emergency service">
            If you or someone else is in immediate danger, contact local emergency services.
          </Notice>
        </>
      }
      success={{
        eyebrow: "Care & support",
        title: "Request received",
        body: "The care team will contact you to arrange a time. Only authorized staff can see your request.",
        action: { label: "Back to professional help", to: "/professional-help" },
      }}
    >
      {(field, member) => (
        <>
          <TextField label="Full name" autoComplete="name" placeholder="Your name" defaultValue={member?.name} {...field("name")} />
          <SelectField label="Counselling type" defaultValue="" {...field("category")}>
            <option value="" disabled>Select a type</option>
            <Options values={COUNSELLING_TYPES} />
          </SelectField>
          <SelectField label="Meeting preference" defaultValue="" {...field("meeting")}>
            <option value="" disabled>Online or in person</option>
            <Options values={MEETING} />
          </SelectField>
          <TextField label="Availability" placeholder="Days and times that suit you" {...field("availability")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Email" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
            <TextField label="Phone" type="tel" autoComplete="tel" placeholder="Country code and phone number" {...field("phone")} />
          </div>
          <Checkbox label="I agree that the counselling team may contact me." {...field("consent")} />
        </>
      )}
    </FormPage>
  );
}
