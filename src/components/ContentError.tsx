import { Info } from "lucide-react";
import { CONTACT } from "../lib/siteContent";
import { Notice } from "./ui/Notice";

export function ContentError({ what }: { what: string }) {
  return (
    <Notice icon={Info} title={`We couldn’t load ${what}.`}>
      Please refresh the page, or call {CONTACT.phone} for details.
    </Notice>
  );
}
