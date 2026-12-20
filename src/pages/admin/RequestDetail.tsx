import { Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useParams } from "react-router-dom";
import { FOLLOW_UP, MEETING } from "../../../supabase/functions/submit/options.ts";
import { ConfirmButton } from "../../components/ConfirmButton";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Badge, StatusBadge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, SelectField, TextArea } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { eventTime, shortDate } from "../../lib/events";
import { call, type RequestRow } from "../../lib/records";
import { KIND_LABEL, statusOf } from "../../lib/status";
import { readForm } from "../../lib/submit";

type Details = Record<string, string | boolean | null>;

interface RecordData {
  request: RequestRow;
  details: Details | null;
  assignee: string | null;
  testimony: { display_name: string } | null;
  notes: { note: string; author: string; created_at: string }[];
}

const FIELDS: [string, string][] = [
  ["name", "Name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["follow_up", "Follow-up preference"],
  ["meeting", "Meeting preference"],
  ["availability", "Availability"],
  ["location", "Preferred location"],
  ["title", "Title"],
  ["message", "Message"],
];

const NAMES: Record<string, string> = { ...FOLLOW_UP, ...MEETING };
const STATUSES = ["received", "in_review", "follow_up", "completed", "declined"];

function show(name: string, value: string) {
  return name === "follow_up" || name === "meeting" ? (NAMES[value] ?? value) : value;
}

function Testimony({ data, reload }: { data: RecordData; reload: () => void }) {
  const consent = data.details?.publish_consent === true;
  const published = data.testimony !== null;
  const change = async (publish: boolean) => {
    const { error } = await call("publish_testimony", { p_id: data.request.id, p_publish: publish });
    if (!error) reload();
    return error;
  };
  return (
    <Panel title="Publication">
      <div className="flex flex-wrap gap-2">
        <Badge tone={consent ? "green" : "wine"}>
          {consent ? "Author agreed to publication" : "Author did not agree to publication"}
        </Badge>
        {data.details?.anonymous === true && <Badge>Publish without name</Badge>}
      </div>
      {consent && !published && (
        <ConfirmButton label="Publish this testimony" title="Publish this testimony?" confirmLabel="Publish" onConfirm={() => change(true)}>
          It will appear on the public Testimonies page as written
          {data.details?.anonymous === true ? ", without the author’s name." : `, under the name ${String(data.details?.name)}.`}
        </ConfirmButton>
      )}
      {published && (
        <ConfirmButton label="Remove from website" title="Remove this testimony?" confirmLabel="Remove" onConfirm={() => change(false)}>
          It will no longer be public. The original record is kept.
        </ConfirmButton>
      )}
    </Panel>
  );
}

function Update({ data, reload }: { data: RecordData; reload: () => void }) {
  const { request } = data;
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const choices = request.kind === "testimony" ? STATUSES.filter((value) => value !== "completed") : STATUSES;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    setPending(true);
    const { error } = await call("update_request", {
      p_id: request.id,
      p_status: values.status || null,
      p_note: values.note,
      p_assign_to_me: values.assign === true,
    });
    setPending(false);
    setProblem(error);
    if (!error) {
      form.reset();
      reload();
    }
  };

  return (
    <Panel title="Update">
      <form onSubmit={save} className="flex flex-col gap-4">
        {request.status !== "published" && (
          <SelectField label="Status" name="status" key={request.status} defaultValue={request.status} hint="The member is told there is an update, without any details.">
            {choices.map((value) => (
              <option key={value} value={value}>{statusOf(value).label}</option>
            ))}
          </SelectField>
        )}
        <TextArea label="Internal note" name="note" maxLength={2000} placeholder="Record a follow-up or next action" hint="Only staff can see notes." />
        <Checkbox label="Assign this record to me" name="assign" />
        <FormProblem message={problem} />
        <div>
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save update"}</Button>
        </div>
      </form>
    </Panel>
  );
}

export default function RequestDetail() {
  const { id = "" } = useParams();
  usePageMeta("Request");
  const record = useLoad(`record:${id}`, async () => {
    const { data, error } = await call<RecordData | null>("open_request", { p_id: id });
    if (error !== null) throw new Error(error);
    return { record: data };
  });

  return (
    <Loaded state={record} what="this record">
      {({ record: data }) => {
        if (!data) {
          return (
            <>
              <WorkspaceHeading title="Access denied" intro="This record does not exist, or your role cannot open it. The attempt was logged." />
              <div><ButtonLink to="/admin/requests">Back to requests</ButtonLink></div>
            </>
          );
        }
        const { request, details } = data;
        return (
          <>
            <WorkspaceHeading
              title={`${KIND_LABEL[request.kind]} ${request.reference}`}
              intro={`Received ${shortDate(new Date(request.created_at))}, ${eventTime(new Date(request.created_at))}`}
              action={<StatusBadge status={request.status} />}
            />
            <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
              <div className="flex min-w-0 flex-col gap-4">
                <Panel title="Private request">
                  <dl className="flex flex-col gap-3 text-sm leading-[22px]">
                    {request.category && (
                      <div>
                        <dt className="font-semibold">Category</dt>
                        <dd className="text-muted">{request.category}</dd>
                      </div>
                    )}
                    {FIELDS.map(([name, label]) => {
                      const value = details?.[name];
                      return typeof value === "string" && value ? (
                        <div key={name}>
                          <dt className="font-semibold">{label}</dt>
                          <dd className="break-words whitespace-pre-line text-muted">{show(name, value)}</dd>
                        </div>
                      ) : null;
                    })}
                  </dl>
                  {details?.hide_name === true && (
                    <Notice icon={Lock} title="The author asked to hide their name" />
                  )}
                </Panel>
                {request.kind === "testimony" && <Testimony data={data} reload={record.reload} />}
                <Panel title="Notes">
                  {data.notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
                  {data.notes.map((note) => (
                    <div key={note.created_at} className="border-t border-line pt-3 text-sm leading-5 first-of-type:border-t-0 first-of-type:pt-0">
                      <p className="whitespace-pre-line">{note.note}</p>
                      <p className="text-xs text-muted">{note.author} · {shortDate(new Date(note.created_at))}</p>
                    </div>
                  ))}
                </Panel>
              </div>
              <div className="flex flex-col gap-4">
                <Notice icon={Lock} title="Restricted content">
                  Opening this record was logged.
                  {data.assignee !== null && ` Assigned to ${data.assignee || "a staff member"}.`}
                </Notice>
                <Update data={data} reload={record.reload} />
              </div>
            </div>
          </>
        );
      }}
    </Loaded>
  );
}
