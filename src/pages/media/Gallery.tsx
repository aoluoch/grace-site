import { ContentError } from "../../components/ContentError";
import { ShowMore } from "../../components/ShowMore";
import { ButtonLink } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Section } from "../../components/ui/Section";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useContent } from "../../lib/content";
import { sortEvents } from "../../lib/events";
import { publishedMedia } from "../../lib/media";
import { mediaUrl } from "../../lib/records";

export default function Gallery() {
  usePageMeta("Gallery", "Photographs from Grace Arena events and ministries.");
  const { status, data } = useLoad("gallery", () => publishedMedia(["gallery"]), { keep: true });
  const events = useContent("events");
  return (
    <>
      <PageHeader
        eyebrow="Watch & listen"
        title="Photo gallery"
        intro="Explore visual stories from Grace Arena events and ministries."
        image={sortEvents(events.items).find((event) => event.image)?.image}
        imagePending={events.status === "loading"}
      />
      <Section>
        {status === "loading" && <p className="text-muted">Loading photos…</p>}
        {status === "error" && <ContentError what="the gallery" />}
        {data && data.length > 0 && (
          <ShowMore items={data}>{(shown) => <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((item) => (
              <li key={item.id}>
                <figure className="flex flex-col gap-2">
                  <img
                    src={mediaUrl(item.image_path ?? "")}
                    alt={item.image_alt ?? ""}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-lg bg-mist object-contain"
                  />
                  <figcaption className="text-sm text-muted">{item.title}</figcaption>
                </figure>
              </li>
            ))}
          </ul>}</ShowMore>
        )}
        {status === "ready" && data?.length === 0 && (
          <Card title="Recent events" action={{ label: "Browse events", to: "/events" }}>
            Photographs will appear here. Until then, see our event artwork and details.
          </Card>
        )}
        <div>
          <ButtonLink to="/sermons" variant="outline">Explore sermons</ButtonLink>
        </div>
      </Section>
    </>
  );
}
