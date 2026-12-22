import { ArrowRight, Info, Play } from "lucide-react";
import { useState } from "react";
import { ContentError } from "../../components/ContentError";
import { ShowMore } from "../../components/ShowMore";
import { ButtonLink } from "../../components/ui/Button";
import { Card, CardGrid } from "../../components/ui/Card";
import { Options, SelectField, TextField } from "../../components/ui/Field";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { publishedMedia } from "../../lib/media";

const FORMATS = { video: "Video", audio: "Audio" };

export default function Sermons() {
  usePageMeta("Sermons", "Sermons, audio teachings and previous broadcasts from Grace Arena Ministries.");
  const { status, data } = useLoad("sermons", () => publishedMedia(["video", "audio"]), { keep: true });
  const [query, setQuery] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState("");

  const all = data ?? [];
  const unique = (values: (string | null)[]) =>
    [...new Set(values.filter((value) => value !== null))].sort();
  const sermons = all.filter(
    (item) =>
      item.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!speaker || item.speaker === speaker) &&
      (!topic || item.topic === topic) &&
      (!format || item.kind === format),
  );

  return (
    <>
      <PageHeader
        eyebrow="Watch & listen"
        title="Find a word for your season."
        intro="Explore sermons, audio teachings, devotionals and previous broadcasts."
      />
      <Section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="Search" type="search" placeholder="Search sermon titles" value={query} onChange={(e) => setQuery(e.target.value)} />
          <SelectField label="Speaker" value={speaker} onChange={(e) => setSpeaker(e.target.value)}>
            <option value="">All speakers</option>
            <Options values={unique(all.map((item) => item.speaker))} />
          </SelectField>
          <SelectField label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics</option>
            <Options values={unique(all.map((item) => item.topic))} />
          </SelectField>
          <SelectField label="Format" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="">Video & audio</option>
            <Options values={FORMATS} />
          </SelectField>
        </div>
        {status === "loading" && <p className="text-muted">Loading sermons…</p>}
        {status === "error" && <ContentError what="sermons" />}
        {status === "ready" && sermons.length === 0 && (
          <Notice icon={Info} title="No sermons match">Try a different search.</Notice>
        )}
        <ShowMore items={sermons}>{(shown) => <CardGrid>
          {shown.map((item) => (
            <Card
              key={item.id}
              icon={Play}
              title={item.title}
              action={{ label: item.kind === "video" ? "Watch message" : "Listen", to: `/sermons/${item.slug}` }}
            >
              {[item.speaker, item.topic].filter(Boolean).join(" · ")}
            </Card>
          ))}
        </CardGrid>}</ShowMore>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/live" variant="outline">Live broadcasts</ButtonLink>
          <ButtonLink to="/devotionals" variant="outline">Devotionals</ButtonLink>
          <ButtonLink to="/gallery" variant="outline">Gallery</ButtonLink>
          <ButtonLink to="/media" variant="text" icon={ArrowRight}>All media</ButtonLink>
        </div>
      </Section>
    </>
  );
}
