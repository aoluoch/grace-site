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
      intro="News, events and announcements from the ministry, by email."
    >
      <div aria-live="polite" className="empty:hidden">
        {sent && (
          <Notice icon={Check} title="You’re on the list">
            Thank you. Every email has a link to unsubscribe at any time.
          </Notice>
        )}
      </div>
      {!sent && (
        <PublicForm form="newsletter" submitLabel="Subscribe" onSent={() => setSent(true)}>
          {(field) => (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <TextField label="Name" autoComplete="name" placeholder="Enter name" {...field("name")} />
                <TextField label="Email" type="email" autoComplete="email" placeholder="Enter email" {...field("email")} />
              </div>
              <Checkbox label="I agree to receive ministry updates by email. I can unsubscribe at any time." {...field("email_opt_in")} />
            </>
          )}
        </PublicForm>
      )}
    </Section>
  );
}
