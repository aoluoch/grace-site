import { ArrowRight } from "lucide-react";
import { Embed } from "../components/Embed";
import { ButtonLink } from "../components/ui/Button";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { FEATURED_SERMON, YOUTUBE_CHANNEL, youtubeEmbed } from "../lib/siteContent";

export default function Sermons() {
  usePageMeta("Watch and listen", "Sermons and broadcasts from Grace Arena Ministries.");
  return (
    <>
      <PageHeader
        eyebrow="Watch & listen"
        title="The Word, wherever you are."
        intro="Watch recent messages from Grace Arena."
      />
      <Section>
        <article className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
          <Embed
            src={youtubeEmbed(FEATURED_SERMON.videoId)}
            title="Play message"
            provider="YouTube"
          />
          <div className="flex flex-col items-start gap-3">
            <p className="label-caps text-muted">Featured broadcast</p>
            <h2 className="font-serif text-[32px] leading-[1.13]">{FEATURED_SERMON.title}</h2>
            <p className="text-sm text-muted">{FEATURED_SERMON.speaker}</p>
            <p className="text-base leading-[23px] text-muted">
              Enjoy the presence of God through praise, worship and the Word.
            </p>
            <ButtonLink to={YOUTUBE_CHANNEL} variant="outline" icon={ArrowRight}>
              More messages on YouTube
            </ButtonLink>
          </div>
        </article>
      </Section>
    </>
  );
}
