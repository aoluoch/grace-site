import { ArrowRight, Check, CircleAlert, Lock, MessageSquare } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SMS_LIMIT, smsParts, smsText } from "../../../../supabase/functions/messages/compose.ts";
import { ConfirmButton } from "../../../components/ConfirmButton";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { StatusBadge } from "../../../components/ui/Badge";
import { Button, ButtonLink } from "../../../components/ui/Button";
import { Options, SelectField, TextArea, TextField } from "../../../components/ui/Field";
import { Notice } from "../../../components/ui/Notice";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../../lib/events";
import {
  type Audience, AUDIENCES, type Campaign, CAMPAIGN_COLUMNS, type Channel, CHANNELS, fromNairobi, messages, nairobiNow,
} from "../../../lib/messages";
import { call, rows } from "../../../lib/records";
import { readForm } from "../../../lib/submit";
import { supabase } from "../../../lib/supabase";
import { toast } from "../../../lib/toast";

const STEPS = ["Channel & audience", "Compose", "Preview", "Schedule"];
const SAMPLE_TOKEN = "AbCdEfGh123456";
const FAILED = "We couldn’t save that. Please try again.";
const people = (count: number) => `${count.toLocaleString("en-KE")} ${count === 1 ? "person" : "people"}`;
const at = (iso: string) => `${shortDate(new Date(iso))}, ${eventTime(new Date(iso))}`;

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap gap-x-2 text-[13px] tracking-wide uppercase">
      {STEPS.map((step, index) => (
        <li key={step} aria-current={index === current ? "step" : undefined} className={index === current ? "font-bold" : "text-muted"}>
          {String(index + 1).padStart(2, "0")} {step}
          {index < STEPS.length - 1 && <span aria-hidden="true" className="ml-2 text-muted">/</span>}
        </li>
      ))}
    </ol>
  );
}

function Layout({ title, step, aside, children }: { title: string; step: number; aside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <WorkspaceHeading title={`New campaign · ${title}`} />
        <Steps current={step} />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel>{children}</Panel>
        {aside}
      </div>
    </>
  );
}

/** How many people would receive it now. Counted by the database, never guessed. */
function useEstimate(channel: Channel, audience: Audience) {
  return useLoad(`estimate:${channel}:${audience}`, async () => {
    const { data, error } = await call<number>("campaign_estimate", { p_channel: channel, p_audience: audience });
    if (error !== null) throw new Error(error);
    return data;
  });
}

function AudienceStep({ campaign }: { campaign: Campaign | null }) {
  const navigate = useNavigate();
  const [channel, setChannel] = useState<Channel>(campaign?.channel ?? "email");
  const [audience, setAudience] = useState<Audience>(campaign?.audience ?? "everyone");
  const [problem, setProblem] = useState<string | null>(null);
  const estimate = useEstimate(channel, audience);

  const next = async () => {
    if (campaign) {
      const { error } = await supabase.from("campaigns").update({ channel, audience }).eq("id", campaign.id);
      if (error) return setProblem(FAILED);
      return navigate(`/admin/communications/${campaign.id}?step=1`);
    }
    const { data, error } = await supabase
      .from("campaigns")
      .insert({ name: `${CHANNELS[channel]} campaign, ${shortDate(new Date())}`, channel, audience })
      .select("id")
      .single();
    if (error) return setProblem(FAILED);
    navigate(`/admin/communications/${data.id}?step=1`, { replace: true });
  };

  return (
    <Layout
      title="Audience"
      step={0}
      aside={<Notice icon={Lock} title="Privacy by design">Counts include only people who agreed to this channel and have not unsubscribed. You never see their addresses.</Notice>}
    >
      <SelectField label="Channel" value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
        <Options values={CHANNELS} />
      </SelectField>
      <SelectField label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
        <Options values={AUDIENCES} />
      </SelectField>
      <TextField label="Exclude" value="Unsubscribed and bounced contacts" readOnly />
      <TextField
        label="Recipients now"
        readOnly
        aria-live="polite"
        value={estimate.status === "loading" ? "Counting…" : estimate.status === "error" ? "Could not count" : people(estimate.data ?? 0)}
      />
      <FormProblem message={problem} />
      <div><Button onClick={next} icon={ArrowRight}>Compose message</Button></div>
    </Layout>
  );
}

function SmsCounter({ body }: { body: string }) {
  const { characters, parts, unicode } = smsParts(smsText(body, SAMPLE_TOKEN));
  return (
    <p className={`text-[13px] ${body.length > SMS_LIMIT ? "text-danger" : "text-muted"}`} aria-live="polite">
      {body.length} of {SMS_LIMIT} characters. With the opt-out link: {characters} characters, {parts} SMS per person
      {unicode && " (a special character such as ’ or an emoji makes each SMS shorter)"}.
    </p>
  );
}

function ComposeStep({ campaign, reload }: { campaign: Campaign; reload: () => void }) {
  const navigate = useNavigate();
  const [body, setBody] = useState(campaign.body);
  const [problem, setProblem] = useState<string | null>(null);
  const sms = campaign.channel === "sms";

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    const name = String(values.name).trim();
    const subject = String(values.subject ?? "").trim();
    if (!name) return setProblem("Give the campaign a name, for your list.");
    if (!sms && !subject) return setProblem("Add a subject line.");
    if (!body.trim()) return setProblem("Write the message.");
    if (sms && body.length > SMS_LIMIT) return setProblem(`Keep an SMS under ${SMS_LIMIT} characters.`);
    const { error } = await supabase.from("campaigns").update({ name, subject: sms ? null : subject, body }).eq("id", campaign.id);
    if (error) return setProblem(FAILED);
    reload();
    navigate(`/admin/communications/${campaign.id}?step=2`);
  };

  return (
    <Layout
      title="Compose"
      step={1}
      aside={
        sms ? (
          <Notice icon={MessageSquare} title="SMS">An opt-out link is added to the end of each message. Long messages are billed as several SMS.</Notice>
        ) : (
          <Notice icon={Lock} title="Plain text, safely">Write in plain text. Blank lines start new paragraphs and web addresses become links. The unsubscribe link is added for you.</Notice>
        )
      }
    >
      <form onSubmit={save} className="flex flex-col gap-4">
        <TextField label="Campaign name" name="name" maxLength={120} defaultValue={campaign.name} hint="Only staff see this." />
        {!sms && <TextField label="Subject" name="subject" maxLength={150} defaultValue={campaign.subject ?? ""} />}
        <TextArea label="Message" rows={sms ? 4 : 12} maxLength={sms ? SMS_LIMIT : 10000} value={body} onChange={(e) => setBody(e.target.value)} />
        {sms && <SmsCounter body={body} />}
        <TextField label="Footer" value={sms ? "Opt-out link included" : "Unsubscribe link and ministry address included"} readOnly />
        <FormProblem message={problem} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" icon={ArrowRight}>Preview message</Button>
          <ButtonLink to={`/admin/communications/${campaign.id}?step=0`} variant="outline">Back</ButtonLink>
        </div>
      </form>
    </Layout>
  );
}

/** Shows the message the way recipients will read it. */
function MessagePreview({ campaign }: { campaign: Campaign }) {
  if (campaign.channel === "sms") {
    return (
      <div className="max-w-sm rounded-2xl rounded-bl-sm bg-mist px-4 py-3 text-sm leading-[21px] whitespace-pre-line [overflow-wrap:anywhere]">
        {smsText(campaign.body, SAMPLE_TOKEN)}
      </div>
    );
  }
  const linkify = (text: string) =>
    text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, index) =>
      index % 2 ? <span key={index} className="text-navy underline">{part}</span> : part,
    );
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white [overflow-wrap:anywhere]">
      <p className="border-b-[3px] border-gold px-5 py-4 text-[15px] font-bold tracking-wide">GRACE ARENA MINISTRIES</p>
      <div className="flex flex-col gap-4 px-5 py-5 text-base leading-[26px]">
        {campaign.body.trim().split(/\n{2,}/).map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">{linkify(paragraph)}</p>
        ))}
      </div>
      <p className="border-t border-line px-5 py-4 text-xs leading-[19px] text-muted">
        You are receiving this because you agreed to hear from Grace Arena Ministries. <span className="underline">Unsubscribe</span>.
        <br />Grace Arena Ministries, Bungoma Road, off Baricho Road, Nairobi, Kenya
      </p>
    </div>
  );
}

function PreviewStep({ campaign }: { campaign: Campaign }) {
  const estimate = useEstimate(campaign.channel, campaign.audience);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const sendTest = async () => {
    setPending(true);
    const { data, error } = await messages<{ sent_to: string }>({ action: "test", campaign: campaign.id }, true);
    setPending(false);
    setTest(data ? { ok: true, text: `A test was sent to ${data.sent_to}.` } : { ok: false, text: error ?? "" });
    toast(data ? { tone: "success", title: "Test sent", body: `Check ${data.sent_to}.` } : { tone: "error", title: "Test not sent", body: error ?? undefined });
  };

  return (
    <Layout
      title="Preview"
      step={2}
      aside={
        <Notice icon={Lock} title={estimate.data === null ? "Counting recipients…" : `${people(estimate.data)} right now`}>
          {CHANNELS[campaign.channel]} · {AUDIENCES[campaign.audience]}. Unsubscribed contacts are left out.
        </Notice>
      }
    >
      {campaign.subject && <TextField label="Subject" value={campaign.subject} readOnly />}
      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold">{campaign.channel === "sms" ? "SMS preview" : "Email preview"}</p>
        <MessagePreview campaign={campaign} />
      </div>
      <div aria-live="polite" className="empty:hidden">
        {test && <Notice icon={test.ok ? Check : CircleAlert} title={test.text} />}
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink to={`/admin/communications/${campaign.id}?step=3`} icon={ArrowRight}>Choose send time</ButtonLink>
        <Button variant="outline" onClick={sendTest} disabled={pending}>{pending ? "Sending test…" : "Send me a test"}</Button>
        <ButtonLink to={`/admin/communications/${campaign.id}?step=1`} variant="text">Edit message</ButtonLink>
      </div>
    </Layout>
  );
}

function ScheduleStep({ campaign, reload }: { campaign: Campaign; reload: () => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"now" | "later">("now");
  const [local, setLocal] = useState(nairobiNow(60));
  const [problem, setProblem] = useState<string | null>(null);
  const estimate = useEstimate(campaign.channel, campaign.audience);
  const count = estimate.data ?? 0;
  const sendAt = mode === "now" ? new Date() : fromNairobi(local);
  const ready = estimate.status === "ready" && count > 0 && (mode === "now" || !Number.isNaN(sendAt.getTime()));
  const sms = campaign.channel === "sms" ? smsParts(smsText(campaign.body, SAMPLE_TOKEN)).parts : 0;

  const schedule = async () => {
    const { error } = await call("schedule_campaign", { p_id: campaign.id, p_send_at: sendAt.toISOString(), p_expected: count });
    if (error) {
      estimate.reload();
      return error;
    }
    reload();
    toast({ tone: "success", title: mode === "now" ? "Campaign is on its way" : "Campaign scheduled", body: `${people(count)} · ${CHANNELS[campaign.channel]}` });
    navigate(`/admin/communications/${campaign.id}?step=done`, { replace: true });
    return null;
  };

  return (
    <Layout
      title="Schedule"
      step={3}
      aside={<Notice icon={Lock} title="Nothing is sent until you confirm">You can unschedule it until sending starts. Scheduling is recorded in the audit log.</Notice>}
    >
      <SelectField label="Send" value={mode} onChange={(e) => setMode(e.target.value as "now" | "later")}>
        <option value="now">Now</option>
        <option value="later">Schedule for later</option>
      </SelectField>
      {mode === "later" && (
        <TextField label="Send date and time" type="datetime-local" value={local} min={nairobiNow()} max={nairobiNow(60 * 24 * 90)} onChange={(e) => setLocal(e.target.value)} />
      )}
      <TextField label="Time zone" value="East Africa Time (UTC+3)" readOnly />
      <TextField
        label="Audience confirmation"
        readOnly
        value={estimate.status === "ready" ? `${people(count)} · ${CHANNELS[campaign.channel]}, opted in` : "Counting…"}
      />
      {estimate.status === "ready" && count === 0 && (
        <Notice icon={CircleAlert} title="Nobody to send to yet">Nobody in this audience has agreed to receive {campaign.channel === "sms" ? "SMS" : "email"} from the ministry.</Notice>
      )}
      <FormProblem message={problem} />
      <div className="flex flex-wrap items-center gap-4">
        {ready ? (
          <ConfirmButton
            primary
            label={mode === "now" ? "Send campaign" : "Schedule campaign"}
            title={mode === "now" ? `Send to ${people(count)} now?` : `Send to ${people(count)} on ${at(sendAt.toISOString())}?`}
            confirmLabel={mode === "now" ? `Send to ${people(count)}` : "Schedule it"}
            onConfirm={async () => {
              const error = await schedule();
              setProblem(error);
              return error;
            }}
          >
            “{campaign.subject ?? campaign.name}” goes by {CHANNELS[campaign.channel]} to {AUDIENCES[campaign.audience].toLowerCase()}.
            {sms > 0 && ` Each person receives ${sms} SMS, so about ${(sms * count).toLocaleString("en-KE")} SMS in all.`}
            {" "}A message cannot be recalled once it is sent.
          </ConfirmButton>
        ) : null}
        <ButtonLink to={`/admin/communications/${campaign.id}?step=2`} variant="outline">Back</ButtonLink>
      </div>
    </Layout>
  );
}

function Report({ campaign, reload, justScheduled }: { campaign: Campaign; reload: () => void; justScheduled: boolean }) {
  const active = campaign.status === "scheduled" || campaign.status === "sending";
  const [openedAt] = useState(() => Date.now());
  // Keeps the numbers current while it sends.
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(reload, 15000);
    return () => clearInterval(timer);
  }, [active, reload]);

  const stats: [string, number | string][] = [
    ["Recipients", campaign.recipients ?? "—"],
    ["Sent", campaign.sent],
    ["Failed", campaign.failed],
    ["Unsubscribed", campaign.unsubscribed],
  ];
  return (
    <>
      <WorkspaceHeading
        title={justScheduled ? (campaign.status === "scheduled" && new Date(campaign.send_at ?? 0).getTime() > openedAt + 60000 ? "Campaign scheduled" : "Campaign is on its way") : campaign.name}
        intro={
          campaign.status === "sent" && campaign.sent_at ? `Sent ${at(campaign.sent_at)}`
            : campaign.send_at ? `${CHANNELS[campaign.channel]} to ${AUDIENCES[campaign.audience].toLowerCase()} · ${at(campaign.send_at)}`
            : undefined
        }
        action={<StatusBadge status={campaign.status} />}
      />
      {justScheduled && (
        <Notice icon={Check} title={campaign.name}>
          Sending starts at the chosen time, within a minute. This page updates as it goes.
        </Notice>
      )}
      {campaign.last_error && active && (
        <Notice icon={CircleAlert} title="Waiting to send">{campaign.last_error} It will start by itself once that is fixed.</Notice>
      )}
      {campaign.last_error && !active && campaign.failed > 0 && (
        <Notice icon={CircleAlert} title="Some messages failed">{campaign.last_error}</Notice>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="font-serif text-[28px] leading-tight">{typeof value === "number" ? value.toLocaleString("en-KE") : value}</dd>
          </div>
        ))}
      </dl>
      <Panel title="Message">
        {campaign.subject && <p className="text-sm"><span className="font-semibold">Subject:</span> {campaign.subject}</p>}
        <MessagePreview campaign={campaign} />
      </Panel>
      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink to="/admin/communications">Back to campaigns</ButtonLink>
        {campaign.status === "scheduled" && (
          <ConfirmButton
            label="Unschedule"
            title="Unschedule this campaign?"
            confirmLabel="Unschedule"
            onConfirm={async () => {
              const { error } = await call("cancel_campaign", { p_id: campaign.id });
              if (!error) {
                reload();
                toast({ tone: "success", title: "Campaign unscheduled", body: "It is back in draft. Nothing was sent." });
              }
              return error;
            }}
          >
            It goes back to draft, so you can change it. Nothing has been sent.
          </ConfirmButton>
        )}
      </div>
    </>
  );
}

export default function CampaignEditor() {
  const { id = "new" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  usePageMeta("Campaign");
  const state = useLoad(`campaign:${id}`, async () => ({
    campaign: id === "new" ? null : await rows<Campaign | null>(supabase.from("campaigns").select(CAMPAIGN_COLUMNS).eq("id", id).maybeSingle()),
  }));
  const step = params.get("step");

  return (
    <Loaded state={state} what="this campaign">
      {({ campaign }) => {
        if (id !== "new" && !campaign) {
          return (
            <>
              <WorkspaceHeading title="Campaign not found" intro="It may have been deleted." />
              <div><ButtonLink to="/admin/communications">Back to campaigns</ButtonLink></div>
            </>
          );
        }
        if (!campaign) return <AudienceStep campaign={null} />;
        if (campaign.status !== "draft") return <Report campaign={campaign} reload={state.reload} justScheduled={step === "done"} />;
        const view =
          step === "0" ? <AudienceStep campaign={campaign} />
            : step === "2" && campaign.body.trim() ? <PreviewStep campaign={campaign} />
            : step === "3" && campaign.body.trim() ? <ScheduleStep campaign={campaign} reload={state.reload} />
            : <ComposeStep campaign={campaign} reload={state.reload} />;
        return (
          <>
            {view}
            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4 text-[13px]">
              <Link to="/admin/communications" className="font-semibold underline-offset-4 hover:underline">Save and close</Link>
              <ConfirmButton
                label="Delete draft"
                title={`Delete “${campaign.name}”?`}
                confirmLabel="Delete draft"
                onConfirm={async () => {
                  const { error } = await supabase.from("campaigns").delete().eq("id", campaign.id);
                  if (error) return FAILED;
                  navigate("/admin/communications");
                  return null;
                }}
              >
                This cannot be undone.
              </ConfirmButton>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}
