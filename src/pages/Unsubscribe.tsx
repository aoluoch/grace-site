import { Check, CircleAlert } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { FormProblem } from "../components/Form";
import { Button, ButtonLink } from "../components/ui/Button";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { useLoad } from "../hooks/useLoad";
import { usePageMeta } from "../hooks/usePageMeta";
import { messages } from "../lib/messages";
import { CONTACT } from "../lib/siteContent";

interface Info {
  channel: "email" | "sms";
  address: string;
  done: boolean;
}

/**
 * The link at the end of every campaign. It asks before acting, because some
 * email security tools open every link in a message.
 */
export default function Unsubscribe() {
  usePageMeta("Unsubscribe");
  const { token = "" } = useParams();
  const info = useLoad(`unsubscribe:${token}`, async () => (await messages<Info>({ action: "info", token })).data);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const stop = async () => {
    setPending(true);
    const { error } = await messages({ action: "unsubscribe", token });
    setPending(false);
    setProblem(error);
    setDone(!error);
  };

  const what = info.data?.channel === "sms" ? "SMS" : "emails";
  const finished = done || info.data?.done;
  return (
    <>
      <PageHeader
        eyebrow="Grace Arena Ministries"
        title={finished ? "You are unsubscribed." : info.data || info.status === "loading" ? `Stop ${what} from Grace Arena?` : "This link has expired."}
        intro={
          finished ? `We won’t send announcement ${what} to ${info.data?.address ?? "you"} again.`
            : info.data ? `This stops announcement ${what} to ${info.data.address}.`
            : info.status === "loading" ? "Checking your link…"
            : "It may be old, or from a test message."
        }
      />
      <Section>
        <div aria-live="polite" className="flex flex-col gap-4">
          {finished && (
            <Notice icon={Check} title="Done">
              You can opt in again at any time from your account or the newsletter form. Messages about your own orders or bookings still reach you.
            </Notice>
          )}
          {info.data && !finished && (
            <>
              <FormProblem message={problem} />
              <div><Button onClick={stop} disabled={pending}>{pending ? "Please wait…" : `Unsubscribe from ${what}`}</Button></div>
            </>
          )}
          {info.status !== "loading" && !info.data && (
            <Notice icon={CircleAlert} title="Other ways to stop messages">
              Members can turn off announcements in their profile. Or call {CONTACT.phone} and we will remove you.
            </Notice>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/account/profile" variant="outline">Communication preferences</ButtonLink>
          <ButtonLink to="/" variant="text">Go to the home page</ButtonLink>
        </div>
      </Section>
    </>
  );
}
