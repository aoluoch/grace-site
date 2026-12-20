import { Check } from "lucide-react";
import { useState } from "react";
import { PublicForm } from "./Form";
import { Checkbox, TextField } from "./ui/Field";
import { Notice } from "./ui/Notice";
import { Section } from "./ui/Section";

export function Newsletter() {
  const [sent, setSent] = useState(false);
  return (
    <Section
      tone="ivory"
      eyebrow="Stay in touch"
      title="Grace Arena in your inbox."
      intro="Choose which ministry updates you’d like to receive."
    >
      <div aria-live="polite" className="empty:hidden">
        {sent && (
          <Notice icon={Check} title="You’re on the list">
            Thank you. You can ask us to stop at any time.
          </Notice>
        )}
      </div>
      {!sent && (
        <PublicForm form="newsletter" submitLabel="Subscribe" onSent={() => setSent(true)}>
          {(field) => (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                <TextField label="Name" autoComplete="name" placeholder="Enter name" {...field("name")} />
                <TextField label="Email" type="email" autoComplete="email" placeholder="Enter email" {...field("email")} />
                <TextField label="Phone (for SMS)" type="tel" autoComplete="tel" placeholder="Enter phone (optional)" {...field("phone")} />
              </div>
              <div className="flex flex-wrap gap-x-6">
                <Checkbox label="Email updates" {...field("email_opt_in")} />
                <Checkbox label="SMS updates (optional)" {...field("sms_opt_in")} />
              </div>
            </>
          )}
        </PublicForm>
      )}
    </Section>
  );
}
