import { Play } from "lucide-react";
import { ButtonLink } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { usePageMeta } from "../../hooks/usePageMeta";
import { GATHERINGS, YOUTUBE_CHANNEL } from "../../lib/siteContent";

export default function Live() {
  usePageMeta("Watch live", "Join Grace Arena Ministries online.");
  return (
    <>
      <PageHeader eyebrow="Watch live" title="Join us online." intro="Grace Arena Ministries · Nairobi, Kenya" />
      <Section>
        <div className="flex flex-col items-start gap-3 rounded-lg bg-navy p-6 text-white lg:p-7">
          <h2 className="font-serif text-[28px] leading-tight">Live broadcasts are on YouTube.</h2>
          <p className="text-sm leading-5 text-pale">Sunday services: {GATHERINGS.sunday}</p>
          <p className="text-sm leading-5 text-pale">Weekly Kesha: {GATHERINGS.kesha}</p>
          <ButtonLink to={`${YOUTUBE_CHANNEL}/live`} variant="gold" icon={Play}>
            Open the channel
          </ButtonLink>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/sermons">Browse previous broadcasts</ButtonLink>
          <ButtonLink to="/prayer/request" variant="outline">Request prayer</ButtonLink>
          <ButtonLink to="/giving" variant="outline">Giving</ButtonLink>
        </div>
      </Section>
    </>
  );
}
