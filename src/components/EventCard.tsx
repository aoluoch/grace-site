import { ArrowRight } from "lucide-react";
import { type EventItem, imageUrl } from "../lib/content";
import { isPastEventDate, parseDate, shortDate } from "../lib/events";
import { displayTitle } from "../lib/text";
import { ButtonLink } from "./ui/Button";

export function EventCard({ event }: { event: EventItem }) {
  const date = parseDate(event.date);
  const title = displayTitle(event.title);
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      {event.image ? (
        <img
          src={imageUrl(event.image, 800)}
          alt=""
          loading="lazy"
          // Posters carry the event details, so they are never cropped.
          className="aspect-[4/5] w-full bg-mist object-contain"
        />
      ) : (
        <div className="aspect-[4/5] bg-mist" />
      )}
      <div className="flex flex-1 flex-col items-start gap-2 p-[18px]">
        <p className="label-caps text-muted">
          {date ? shortDate(date) : "Date to be confirmed"}
          {date && isPastEventDate(date) && " · Past"}
        </p>
        <h3 className="font-serif text-2xl leading-[27px]">{title}</h3>
        <ButtonLink to={`/events/${event.id}`} variant="text" icon={ArrowRight}>
          View details<span className="sr-only">: {title}</span>
        </ButtonLink>
      </div>
    </article>
  );
}

export function EventCardSkeletons() {
  return Array.from({ length: 3 }, (_, index) => (
    <div key={index} className="aspect-[4/6.4] animate-pulse rounded-lg bg-mist" aria-hidden="true" />
  ));
}
