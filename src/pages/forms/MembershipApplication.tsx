import { Heart } from "lucide-react";
import { LOCATIONS } from "../../../supabase/functions/submit/options.ts";
import { FormPage } from "../../components/Form";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function MembershipApplication() {
  usePageMeta("Membership application", "Apply to become a member of Grace Arena Ministries.");
  return (
    <FormPage
      form="membership"
      eyebrow="Become a member"
      title="Membership application"
      intro="Tell us about yourself and your next step in ministry."
      submitLabel="Submit application"
      aside={
        <Notice icon={Heart} title="What happens next?">
          The ministry team reviews applications and will contact you. Sign in first to follow
          yours in your account.
        </Notice>
      }
      success={{
        eyebrow: "Membership",
        title: "Application received",
        body: "The ministry team will be in touch. If you were signed in, you can see the status in your account.",
        action: { label: "Track application", to: "/account/membership" },
      }}
    >
      {(field, member) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" autoComplete="name" placeholder="Your name" defaultValue={member?.name} {...field("name")} />
            <TextField label="Email" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
          </div>
          <TextField label="Phone" type="tel" autoComplete="tel" placeholder="Country code and phone number" {...field("phone")} />
          <SelectField label="Preferred location" defaultValue="" {...field("location")}>
            <option value="" disabled>Select a location</option>
            <Options values={LOCATIONS} />
          </SelectField>
          <TextArea label="How would you like to connect?" placeholder="Tell us about your interests" {...field("message")} />
          <Checkbox label="I consent to contact about my application." {...field("consent")} />
        </>
      )}
    </FormPage>
  );
}
