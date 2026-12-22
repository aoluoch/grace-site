import { Book } from "lucide-react";
import { ContentError } from "../../components/ContentError";
import { ShowMore } from "../../components/ShowMore";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { publishedMedia } from "../../lib/media";

export default function Devotionals() {
  usePageMeta("Devotionals", "Published reflections from Grace Arena Ministries.");
  const { status, data } = useLoad("devotionals", () => publishedMedia(["devotional"]), { keep: true });
  return (
    <>
      <PageHeader
        eyebrow="Watch & listen"
        title="Devotionals"
        intro="Read published reflections and return to the ones you save."
      />
      <Section>
        {status === "loading" && <p className="text-muted">Loading devotionals…</p>}
        {status === "error" && <ContentError what="devotionals" />}
        {status === "ready" && data?.length === 0 && (
          <Notice icon={Book} title="No readings have been published yet">
            New devotionals will appear here.
          </Notice>
        )}
        <ShowMore items={data ?? []}>{(shown) => <CardGrid>
          {shown.map((item) => (
            <Card key={item.id} icon={Book} title={item.title} action={{ label: "Read", to: `/devotionals/${item.slug}` }}>
              {[item.scripture, item.speaker].filter(Boolean).join(" · ")}
            </Card>
          ))}
        </CardGrid>}</ShowMore>
        <div>
          <ButtonLink to="/sermons" variant="outline">Explore sermons</ButtonLink>
        </div>
      </Section>
    </>
  );
}
