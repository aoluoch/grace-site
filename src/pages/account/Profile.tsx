import { Check } from "lucide-react";
import { type FormEvent, useState } from "react";
import { LOCATIONS } from "../../../supabase/functions/submit/options.ts";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { rows } from "../../lib/records";
import { signOut, useSession } from "../../lib/session";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";
import { toast } from "../../lib/toast";

interface ProfileRow {
  full_name: string;
  phone: string | null;
  preferred_location: string | null;
  email_opt_in: boolean;
  sms_opt_in: boolean;
}

export default function Profile() {
  usePageMeta("Profile and security");
  const { session } = useSession();
  const user = session?.user.id ?? "";
  const profile = useLoad(`profile:${user}`, () =>
    rows<ProfileRow>(
      supabase
        .from("profiles")
        .select("full_name, phone, preferred_location, email_opt_in, sms_opt_in")
        .eq("id", user)
        .single(),
    ),
  );
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    setSaved(false);
    const name = String(values.full_name).trim();
    const phone = String(values.phone).trim();
    if (!name) return setProblem("Enter your name.");
    if (values.sms_opt_in && !phone) return setProblem("Add a phone number to receive SMS updates.");
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: name,
        phone: phone || null,
        preferred_location: values.preferred_location || null,
        email_opt_in: values.email_opt_in,
        sms_opt_in: values.sms_opt_in,
      })
      .eq("id", user);
    // Keeps greetings and filled-in forms in step with the profile.
    if (!error) await supabase.auth.updateUser({ data: { full_name: name } });
    setProblem(error ? "We couldn’t save that. Please try again." : null);
    setSaved(!error);
    if (!error) toast({ tone: "success", title: "Profile saved", body: "Your details and communication choices are up to date." });
  };

  return (
    <>
      <WorkspaceHeading serif title="Profile and security" intro="Manage your details, password and communication preferences." />
      <Loaded state={profile} what="your profile">
        {(data) => (
          <form onSubmit={save} className="flex flex-col gap-4">
            <Panel title="Your details">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" name="full_name" autoComplete="name" maxLength={120} defaultValue={data.full_name} />
                <TextField label="Email" value={session?.user.email ?? ""} readOnly />
                <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={32} defaultValue={data.phone ?? ""} />
                <SelectField label="Preferred location" name="preferred_location" defaultValue={data.preferred_location ?? ""}>
                  <option value="">No preference</option>
                  <Options values={LOCATIONS} />
                </SelectField>
              </div>
            </Panel>
            <Panel title="Communication preferences">
              <div>
                <Checkbox label="Email announcements" name="email_opt_in" defaultChecked={data.email_opt_in} />
                <Checkbox label="SMS announcements" name="sms_opt_in" defaultChecked={data.sms_opt_in} />
              </div>
            </Panel>
            <FormProblem message={problem} />
            <div aria-live="polite" className="empty:hidden">{saved && <Notice icon={Check} title="Your profile is saved." />}</div>
            <div>
              <Button type="submit">Save profile</Button>
            </div>
          </form>
        )}
      </Loaded>
      <Panel title="Security">
        <p className="text-sm text-muted">We’ll email you a link to choose a new password.</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/forgot-password" variant="outline">Change password</ButtonLink>
          <Button variant="outline" onClick={() => signOut({ everywhere: true })}>
            Sign out on all devices
          </Button>
        </div>
      </Panel>
    </>
  );
}
