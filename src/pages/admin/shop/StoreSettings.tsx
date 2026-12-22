import { Check, CircleAlert } from "lucide-react";
import { type FormEvent, useState } from "react";
import { FormProblem } from "../../../components/Form";
import { Loaded, Panel, WorkspaceHeading } from "../../../components/Workspace";
import { Button } from "../../../components/ui/Button";
import { Checkbox, TextArea, TextField } from "../../../components/ui/Field";
import { Notice } from "../../../components/ui/Notice";
import { useLoad } from "../../../hooks/useLoad";
import { usePageMeta } from "../../../hooks/usePageMeta";
import { storeSettings } from "../../../lib/shop";
import { readForm } from "../../../lib/submit";
import { supabase } from "../../../lib/supabase";
import { toast } from "../../../lib/toast";

export default function StoreSettingsPage() {
  usePageMeta("Store settings");
  const settings = useLoad("admin-store", storeSettings);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget);
    const whole = (name: string) => (values[name] === "" ? null : Number(values[name]));
    const [standard, express, free] = [whole("standard"), whole("express"), whole("free")];
    setSaved(false);
    if (standard === null || ![standard, express ?? 0, free ?? 1].every((value) => Number.isInteger(value) && value >= 0)) {
      return setProblem("Use whole shillings for delivery amounts.");
    }
    const { error } = await supabase.from("store_settings").update({
      shop_open: values.shop_open, giving_open: values.giving_open,
      delivery_standard: standard, delivery_express: express, free_delivery_over: free,
      vat_rate: Number(values.vat_rate), vat_included: values.vat_included,
      delivery_policy: values.delivery_policy, returns_policy: values.returns_policy,
    }).eq("id", true);
    setProblem(error ? "We couldn’t save that. Please check the amounts." : null);
    setSaved(!error);
    toast(error ? { tone: "error", title: "Settings not saved", body: "Please check the amounts and try again." } : { tone: "success", title: "Store settings saved", body: "New orders use these settings straight away." });
  };

  return (
    <>
      <WorkspaceHeading title="Store settings" intro="Opening, delivery, VAT and policies. Changes apply to new orders straight away." />
      <Loaded state={settings} what="store settings">
        {(data) => (
          <form onSubmit={save} className="flex flex-col gap-4">
            <Panel title="Open for payments">
              <Notice icon={CircleAlert} title="Open these only when Paystack is ready">With a Paystack test key, orders look real but no money arrives.</Notice>
              <div>
                <Checkbox label="Take shop orders" name="shop_open" defaultChecked={data.shop_open} />
                <Checkbox label="Take gifts online" name="giving_open" defaultChecked={data.giving_open} />
              </div>
            </Panel>
            <Panel title="Delivery">
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField label="Standard (KES)" name="standard" type="number" min={0} defaultValue={data.delivery_standard} />
                <TextField label="Express (KES)" name="express" type="number" min={0} defaultValue={data.delivery_express ?? ""} hint="Leave empty to switch it off." />
                <TextField label="Free standard delivery from (KES)" name="free" type="number" min={1} defaultValue={data.free_delivery_over ?? ""} hint="Leave empty to switch it off." />
              </div>
              <TextArea label="Delivery information" name="delivery_policy" hint="Leave empty to use the standard wording on the Delivery and returns page." rows={4} maxLength={4000} defaultValue={data.delivery_policy} />
            </Panel>
            <Panel title="VAT">
              <TextField label="Rate (%)" name="vat_rate" type="number" min={0} max={50} step="0.01" defaultValue={data.vat_rate} />
              <Checkbox label="Product prices already include VAT" name="vat_included" defaultChecked={data.vat_included} />
            </Panel>
            <Panel title="Returns">
              <TextArea label="Returns policy" name="returns_policy" hint="Leave empty to use the standard wording. Anything you write here replaces it." rows={8} maxLength={4000} defaultValue={data.returns_policy} />
            </Panel>
            <FormProblem message={problem} />
            <div aria-live="polite" className="empty:hidden">{saved && <Notice icon={Check} title="Settings saved" />}</div>
            <div><Button type="submit">Save settings</Button></div>
          </form>
        )}
      </Loaded>
    </>
  );
}
