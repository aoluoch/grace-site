import { ArrowRight, Headphones, Play } from "lucide-react";
import { useLocation, useParams } from "react-router-dom";
import { ContentError } from "../../components/ContentError";
import { Embed } from "../../components/Embed";
import { SaveButton } from "../../components/SaveButton";
import { SystemState } from "../../components/SystemState";
import { ButtonLink } from "../../components/ui/Button";
import { Notice } from "../../components/ui/Notice";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { mediaBySlug } from "../../lib/media";
import type { MediaRow } from "../../lib/records";
import { youtubeEmbed } from "../../lib/siteContent";

/** About 200 words a minute. */
const readingTime = (text: string) =>
  `${Math.max(1, Math.round(text.split(/\s+/).length / 200))} min read`;

function Detail({ item, path }: { item: MediaRow; path: string }) {
  usePageMeta(item.title, item.description ?? undefined);
  const devotional = item.kind === "devotional";
  return (
    <>
      <PageHeader
        eyebrow={devotional ? "Devotionals" : "Sermons"}
        title={item.title}
        intro={[item.speaker, item.scripture, devotional && item.body && readingTime(item.body)]
          .filter(Boolean)
          .join(" · ")}
      />
      <Section>
        {devotional ? (
          <div className="max-w-3xl text-base leading-[28px] whitespace-pre-line text-muted">{item.body}</div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
            {item.video_id ? (
              <Embed src={youtubeEmbed(item.video_id)} title="Play video" provider="YouTube" />
            ) : (
              <div className="flex min-h-56 flex-col items-center justify-center gap-4 bg-mist p-6">
                <Headphones size={40} strokeWidth={1.5} aria-hidden="true" />
                <ButtonLink to={item.audio_url ?? "/sermons"} icon={Play}>Listen to audio</ButtonLink>
              </div>
            )}
            <div className="flex flex-col items-start gap-3">
              <h2 className="font-serif text-[26px] leading-tight">About this message</h2>
              <p className="text-base leading-[23px] text-muted">{item.description}</p>
              <SaveButton mediaId={item.id} path={path} />
              {item.video_id && (
                <Notice icon={Play} title="Captions and playback">
                  Use the player’s captions where available. Video never starts by itself.
                </Notice>
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4">
          {devotional && <SaveButton mediaId={item.id} path={path} />}
          <ButtonLink to={devotional ? "/devotionals" : "/sermons"} variant="text" icon={ArrowRight}>
            {devotional ? "More devotionals" : "More sermons"}
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}

export default function MediaDetail() {
  const { slug = "" } = useParams();
  const { pathname } = useLocation();
  const { status, data } = useLoad(`media:${slug}`, () => mediaBySlug(slug), { keep: true });
  if (status === "loading") return <div className="min-h-[60vh] bg-ivory" aria-busy="true" />;
  if (status === "error") {
    return (
      <Section>
        <ContentError what="this page" />
      </Section>
    );
  }
  return data ? <Detail item={data} path={pathname} /> : <SystemState state="notFound" />;
}
