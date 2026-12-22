import { ArrowRight, Calendar, Info } from "lucide-react";
import { useState } from "react";
import { ContentError } from "../components/ContentError";
import { Card, CardGrid } from "../components/ui/Card";
import { Options, SelectField } from "../components/ui/Field";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { useLoad } from "../hooks/useLoad";
import { usePageMeta } from "../hooks/usePageMeta";
import { eventTime, shortDate } from "../lib/events";
import { allRows, SLOT_COLUMNS, type SlotRow } from "../lib/records";
import { MODE_LABEL } from "../lib/status";
import { supabase } from "../lib/supabase";
import { ButtonLink } from "../components/ui/Button";
import { ShowMore } from "../components/ShowMore";

const RANGES = { "14": "Next two weeks", "60": "Next two months" };

export default function SpiritualGuidance() {
  usePageMeta("Book spiritual guidance", "Choose an appointment with Grace Arena Ministries.");
  const [type, setType] = useState("");
  const [days, setDays] = useState("60");
  const { status, data } = useLoad("slots", () =>
    // Every time in the longest range, so full ones cannot hide free ones further on.
    allRows<SlotRow>((from, to) =>
      supabase
        .from("appointment_slots")
        .select(SLOT_COLUMNS)
        .eq("status", "open")
        .gt("starts_at", new Date().toISOString())
        .lt("starts_at", new Date(Date.now() + 60 * 86_400_000).toISOString())
        .order("starts_at")
        .order("id")
        .range(from, to),
    ),
  );

  const [openedAt] = useState(() => Date.now());
  const limit = openedAt + Number(days) * 86_400_000;
  const free = (data ?? []).filter((slot) => slot.booked < slot.capacity);
  const types = [...new Set(free.map((slot) => slot.type.name))];
  const slots = free.filter(
    (slot) =>
      (!type || slot.type.name === type) && new Date(slot.starts_at).getTime() < limit,
  );

  return (
    <>
      <PageHeader
        eyebrow="Personal appointments"
        title="Book spiritual guidance."
        intro="Choose a time that suits you. You need an account to book, so you can manage or cancel it later."
      />
      <Section>
        {free.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField label="Appointment type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              <Options values={types} />
            </SelectField>
            <SelectField label="Date range" value={days} onChange={(e) => setDays(e.target.value)}>
              <Options values={RANGES} />
            </SelectField>
          </div>
        )}
        {status === "loading" && <p className="text-muted">Checking available times…</p>}
        {status === "error" && <ContentError what="available times" />}
        {status === "ready" && slots.length === 0 && (
          <Notice icon={Info} title="No appointments available">
            Check again later, or request counselling and the team will contact you.
          </Notice>
        )}
        <ShowMore items={slots}>{(shown) => <CardGrid>
          {shown.map((slot) => {
            const start = new Date(slot.starts_at);
            return (
              <Card
                key={slot.id}
                icon={Calendar}
                title={`${shortDate(start)}, ${eventTime(start)}`}
                action={{ label: "Select this time", to: `/spiritual-guidance/${slot.id}` }}
              >
                {slot.type.name} · {MODE_LABEL[slot.mode]}
              </Card>
            );
          })}
        </CardGrid>}</ShowMore>
        <div className="flex flex-wrap gap-4">
          <ButtonLink to="/account/appointments" variant="text" icon={ArrowRight}>
            My appointments
          </ButtonLink>
          <ButtonLink to="/counselling" variant="text" icon={ArrowRight}>
            Request counselling
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
