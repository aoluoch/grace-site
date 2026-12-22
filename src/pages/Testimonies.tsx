import { Heart } from "lucide-react";
import { ContentError } from "../components/ContentError";
import { Pager } from "../components/Paged";
import { ButtonLink } from "../components/ui/Button";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePaged } from "../hooks/usePaged";
import { usePageMeta } from "../hooks/usePageMeta";
import type { TestimonyRow } from "../lib/records";
import { supabase } from "../lib/supabase";

export default function Testimonies() {
  usePageMeta("Testimonies", "Stories shared with permission by the Grace Arena family.");
  const { status, data, page, more, busy, go } = usePaged<TestimonyRow>(
    "testimonies",
    (from, to) =>
      supabase
        .from("testimonies")
        .select("id, display_name, category, title, body, published_at")
        .order("published_at", { ascending: false })
        .order("id")
        .range(from, to),
    { size: 20 },
  );
  return (
    <>
      <PageHeader
        eyebrow="Testimonies"
        title="Stories shared with permission"
        intro="Testimonies are reviewed before publication."
      />
      <Section>
        {status === "loading" && <p className="text-muted">Loading stories…</p>}
        {status === "error" && <ContentError what="the stories" />}
        {status === "ready" && page === 0 && data?.length === 0 && (
          <Notice icon={Heart} title="No stories have been published yet">
            Yours could be the first to encourage someone.
          </Notice>
        )}
        {data?.map((story) => (
          <article key={story.id} className="flex flex-col gap-3 rounded-lg border border-line p-5 lg:p-6">
            {story.category && <p className="label-caps text-muted">{story.category}</p>}
            <h2 className="font-serif text-[26px] leading-[1.15]">{story.title}</h2>
            <p className="max-w-3xl text-base leading-[26px] whitespace-pre-line text-muted">{story.body}</p>
            <p className="text-sm font-semibold">{story.display_name}</p>
          </article>
        ))}
        <Pager page={page} more={more} busy={busy} onPage={(next) => { go(next); window.scrollTo({ top: 0 }); }} />
        <div>
          <ButtonLink to="/testimonies/share">Share your testimony</ButtonLink>
        </div>
      </Section>
    </>
  );
}
