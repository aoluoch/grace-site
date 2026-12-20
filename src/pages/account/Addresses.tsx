import { type FormEvent, useState } from "react";
import { COUNTIES } from "../../../supabase/functions/pay/validate.ts";
import { ConfirmButton } from "../../components/ConfirmButton";
import { FormProblem } from "../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../components/Workspace";
import { Button } from "../../components/ui/Button";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Table } from "../../components/ui/Table";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { rows } from "../../lib/records";
import { readForm } from "../../lib/submit";
import { supabase } from "../../lib/supabase";
import type { Address } from "../shop/Checkout";
import { toast } from "../../lib/toast";

export default function Addresses() {
  usePageMeta("Saved addresses");
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const addresses = useLoad("my-addresses", () =>
    rows<Address[]>(supabase.from("addresses").select("id, label, recipient, phone, street, city, county").order("created_at")),
  );

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(
      Object.entries(readForm(event.currentTarget)).map(([name, value]) => [name, String(value).trim()]),
    );
    if (Object.values(values).some((value) => !value)) return setProblem("Please fill in every field.");
    if (!/^\+?[\d\s()-]{7,32}$/.test(values.phone)) return setProblem("Enter a valid phone number.");
    const { error } = await supabase.from("addresses").insert(values);
    setProblem(error ? "We couldn’t save that. Please try again." : null);
    if (!error) {
      setAdding(false);
      addresses.reload();
      toast({ tone: "success", title: "Address saved", body: "You can choose it at checkout." });
    }
  };

  return (
    <>
      <WorkspaceHeading serif title="Saved addresses" intro="Keep delivery details ready for checkout." action={!adding && <Button onClick={() => setAdding(true)}>Add address</Button>} />
      {adding && (
        <Panel title="Add an address">
          <form onSubmit={add} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Address label" name="label" maxLength={40} placeholder="e.g. Home" />
              <TextField label="Recipient" name="recipient" maxLength={120} autoComplete="name" />
              <TextField label="Phone" name="phone" type="tel" maxLength={32} autoComplete="tel" />
              <TextField label="Street address" name="street" maxLength={300} placeholder="Building and street" autoComplete="street-address" />
              <TextField label="City or town" name="city" maxLength={80} autoComplete="address-level2" />
              <SelectField label="County" name="county" defaultValue="Nairobi"><Options values={COUNTIES} /></SelectField>
            </div>
            <FormProblem message={problem} />
            <div className="flex gap-2">
              <Button type="submit">Save address</Button>
              <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
            </div>
          </form>
        </Panel>
      )}
      <Loaded state={addresses} what="your addresses">
        {(data) => (
          <Table
            caption="Your addresses"
            rows={data}
            rowKey={(row) => row.id}
            empty="You have no saved addresses."
            columns={[
              { label: "Label", cell: (row) => row.label },
              { label: "Recipient", cell: (row) => `${row.recipient} · ${row.phone}` },
              { label: "Address", cell: (row) => `${row.street}, ${row.city}, ${row.county}` },
              {
                label: "",
                cell: (row) => (
                  <ConfirmButton label="Delete" title={`Delete “${row.label}”?`} confirmLabel="Delete address" onConfirm={async () => {
                    const { error } = await supabase.from("addresses").delete().eq("id", row.id);
                    if (!error) {
                      addresses.reload();
                      toast({ tone: "success", title: "Address deleted" });
                    }
                    return error ? "We couldn’t delete that. Please try again." : null;
                  }}>
                    Orders you already placed are not affected.
                  </ConfirmButton>
                ),
              },
            ]}
          />
        )}
      </Loaded>
    </>
  );
}
