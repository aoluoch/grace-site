import { Lock } from "lucide-react";
import { FOLLOW_UP, PRAYER_CATEGORIES } from "../../../supabase/functions/submit/options.ts";
import { FormPage } from "../../components/Form";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function RequestPrayer() {
  usePageMeta("Request prayer", "Share a private prayer request with the Grace Arena prayer team.");
  return (
    <FormPage
      form="prayer"
      eyebrow="Prayer Centre / Private request"
      title="Request prayer"
      intro="Tell the prayer team how they can pray with you."
      submitLabel="Send prayer request"
      aside={
        <Notice icon={Lock} title="Your request stays private">
          Only authorized staff can open requests, and every time one is opened it is recorded.
        </Notice>
      }
      success={{
        eyebrow: "Prayer Centre",
        title: "Prayer request received",
        body: "Keep your reference for contacting the prayer team. If you were signed in, you can follow its status in your account.",
        action: { label: "Track my request", to: "/account/prayer" },
      }}
    >
      {(field, member) => (
        <>
          <TextField label="Full name" autoComplete="name" placeholder="Your name" defaultValue={member?.name} {...field("name")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Category" defaultValue="" {...field("category")}>
              <option value="" disabled>Select a category</option>
              <Options values={PRAYER_CATEGORIES} />
            </SelectField>
            <SelectField label="Follow-up preference" defaultValue="" {...field("follow_up")}>
              <option value="" disabled>Select a preference</option>
              <Options values={FOLLOW_UP} />
            </SelectField>
            <TextField label="Email address (for email follow-up)" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
            <TextField label="Phone (for phone follow-up)" type="tel" autoComplete="tel" placeholder="Country code and phone number" {...field("phone")} />
          </div>
          <TextField label="Request title" placeholder="Give your request a short title" {...field("title")} />
          <TextArea label="How can we pray?" placeholder="Share as much or as little as you feel comfortable with." {...field("message")} />
          <div>
            <Checkbox label="Hide my name from the prayer team." {...field("hide_name")} />
            <Checkbox label="I consent to the private handling of my request." {...field("consent")} />
          </div>
        </>
      )}
    </FormPage>
  );
}
