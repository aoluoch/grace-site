import { Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ConfirmButton } from "../../components/ConfirmButton";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Badge } from "../../components/ui/Badge";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { call } from "../../lib/records";
import { type Role, ROLES } from "../../lib/staff";
import { readForm } from "../../lib/submit";
import { useSession } from "../../lib/session";
import { toast } from "../../lib/toast";

interface Staff {
  user_id: string;
  email: string;
  full_name: string;
  roles: Role[];
  two_step: boolean;
}

export default function Roles() {
  usePageMeta("Roles and permissions");
  const [problem, setProblem] = useState<string | null>(null);
  const me = useSession().session?.user.id;
  const staff = useLoad("staff-list", async () => {
    const { data, error } = await call<Staff[]>("list_staff");
    if (error !== null) throw new Error(error);
    return data;
  });

  const grant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form);
    const { error } = await call("set_staff_role", { p_email: values.email, p_role: values.role, p_grant: true });
    setProblem(error);
    if (!error) {
      form.reset();
      staff.reload();
      toast({ tone: "success", title: "Role given", body: `${ROLES[values.role as Role].label} access starts the next time they open the staff workspace.` });
    }
  };

  return (
    <>
      <WorkspaceHeading
        title="Roles and permissions"
        intro="Choose what each member of staff can see and do."
        action={<ButtonLink to="/admin/audit" variant="outline">Review audit log</ButtonLink>}
      />
      <Notice icon={Lock} title="Enforced by the database">
        Every change here is logged, and takes effect immediately. Nobody can change their own
        roles, so a super admin can never remove themselves or lock everyone out.
      </Notice>
      <Panel title="Give someone a role">
        <form onSubmit={grant} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Account email" name="email" type="email" required hint="They need a confirmed Grace Arena account first." />
            <SelectField label="Role" name="role" defaultValue="prayer_team">
              <Options values={Object.fromEntries(Object.entries(ROLES).map(([role, { label }]) => [role, label]))} />
            </SelectField>
          </div>
          <FormProblem message={problem} />
          <div><Button type="submit">Give role</Button></div>
        </form>
      </Panel>
      <Loaded state={staff} what="staff">
        {(data) => (
          <Table
            caption="Staff"
            rows={data}
            rowKey={(row) => row.user_id}
            empty="No staff yet."
            columns={[
              { label: "Name", cell: (row) => <>{row.full_name || "—"}{row.user_id === me && <> <Badge tone="mist">You</Badge></>}</> },
              { label: "Email", cell: (row) => row.email },
              { label: "Two-step sign-in", cell: (row) => <Badge tone={row.two_step ? "green" : "gold"}>{row.two_step ? "On" : "Not set up"}</Badge> },
              {
                label: "Roles",
                cell: (row) => (
                  <span className="flex flex-col">
                    {row.roles.map((role) => (
                      <span key={role} className="flex min-h-11 flex-wrap items-center gap-3">
                        {ROLES[role].label}
                        {row.user_id === me ? (
                          <span className="text-xs text-muted">Only another super admin can change this</span>
                        ) : (
                        <ConfirmButton
                          label="Remove"
                          title="Remove this role?"
                          confirmLabel="Remove role"
                          onConfirm={async () => {
                            const { error } = await call("set_staff_role", { p_email: row.email, p_role: role, p_grant: false });
                            if (!error) {
                              staff.reload();
                              toast({ tone: "success", title: "Role removed", body: `${row.full_name || row.email} no longer has ${ROLES[role].label} access.` });
                            }
                            return error;
                          }}
                        >
                          {row.full_name || row.email} will lose {ROLES[role].label} access straight away.
                        </ConfirmButton>
                        )}
                      </span>
                    ))}
                  </span>
                ),
              },
            ]}
          />
        )}
      </Loaded>
      <h2 className="text-lg font-semibold">What each role can do</h2>
      <Table
        caption="Role permissions"
        rows={Object.values(ROLES)}
        rowKey={(row) => row.label}
        empty=""
        columns={[
          { label: "Role", cell: (row) => row.label },
          { label: "Can use", cell: (row) => row.can },
          { label: "Limits", cell: (row) => row.cannot },
        ]}
      />
    </>
  );
}
