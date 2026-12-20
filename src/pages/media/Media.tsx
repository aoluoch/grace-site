import { Book, Calendar, Play } from "lucide-react";
import { Card, CardGrid } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Media() {
  usePageMeta("Media", "Sermons, devotionals and photographs from Grace Arena Ministries.");
  return (
    <>
      <PageHeader
        eyebrow="Grace Arena media"
        title="Continue in the Word."
        intro="Browse media and save the resources you want to return to."
      />
      <Section>
        <CardGrid>
          <Card icon={Play} title="Sermons & audio" action={{ label: "Browse sermons", to: "/sermons" }}>
            Find messages by speaker, topic or format.
          </Card>
          <Card icon={Book} title="Devotionals" action={{ label: "Read devotionals", to: "/devotionals" }}>
            Published readings with scripture, author and reading time.
          </Card>
          <Card icon={Calendar} title="Gallery" action={{ label: "See the gallery", to: "/gallery" }}>
            Photographs from our gatherings.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
