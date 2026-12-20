import { Lock } from "lucide-react";
import { TESTIMONY_CATEGORIES } from "../../../supabase/functions/submit/options.ts";
import { FormPage } from "../../components/Form";
import { Checkbox, Options, SelectField, TextArea, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function ShareTestimony() {
  usePageMeta("Share your testimony", "Tell Grace Arena Ministries what God has done.");
  return (
    <FormPage
      form="testimony"
      eyebrow="Prayer Centre / Testimonies"
      title="Share your testimony"
      intro="Your submission will be reviewed before anything is published."
      submitLabel="Submit testimony"
      aside={
        <Notice icon={Lock} title="You control what is shared">
          Your story is never public unless you agree below and the ministry approves it.
        </Notice>
      }
      success={{
        eyebrow: "Testimonies",
        title: "Testimony submitted",
        body: "Your story has been sent for review. It is not published yet.",
        action: { label: "Return to Prayer Centre", to: "/prayer" },
      }}
    >
      {(field, member) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" autoComplete="name" placeholder="Your full name" defaultValue={member?.name} {...field("name")} />
            <TextField label="Email" type="email" autoComplete="email" placeholder="name@example.com" defaultValue={member?.email} {...field("email")} />
          </div>
          <SelectField label="Category" defaultValue="" {...field("category")}>
            <option value="" disabled>Select a category</option>
            <Options values={TESTIMONY_CATEGORIES} />
          </SelectField>
          <TextField label="Testimony title" placeholder="Give your story a title" {...field("title")} />
          <TextArea label="Your testimony" rows={7} placeholder="Write your story" {...field("message")} />
          <div>
            <Checkbox label="I agree that my story may be published if the ministry approves it." {...field("publish_consent")} />
            <Checkbox label="Publish without my name." {...field("anonymous")} />
            <Checkbox label="I consent to the ministry reading and keeping my story." {...field("consent")} />
          </div>
        </>
      )}
    </FormPage>
  );
}
