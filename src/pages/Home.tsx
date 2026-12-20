import {
  ArrowRight,
  Book,
  Calendar,
  Heart,
  MapPin,
  Play,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";
import portrait from "../assets/apostle-david-owusu.jpg";
import { ContentError } from "../components/ContentError";
import { Declarations } from "../components/Declarations";
import { Embed } from "../components/Embed";
import { EventCard, EventCardSkeletons } from "../components/EventCard";
import { Newsletter } from "../components/Newsletter";
import { ButtonLink } from "../components/ui/Button";
import { Card, CardGrid } from "../components/ui/Card";
import { Notice } from "../components/ui/Notice";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { useContent } from "../lib/content";
import { sortEvents } from "../lib/events";
import { FEATURED_SERMON, GATHERINGS, YOUTUBE_CHANNEL, youtubeEmbed } from "../lib/siteContent";

const nextSteps = [
  { label: "Visit us", to: "/locations", icon: MapPin },
  { label: "Prayer", to: "/prayer", icon: Heart },
  { label: "Sermons", to: "/sermons", icon: Play },
  { label: "Events", to: "/events", icon: Calendar },
  { label: "Give", to: "/giving", icon: Heart },
  { label: "Shop", to: "/shop", icon: ShoppingBag },
];

const values = ["Love / Word", "Prayer / Service", "Excellence / Discipleship"];

function Hero() {
  return (
    <section className="bg-dark text-white">
      {/* Text keeps the page gutter while the portrait runs to the screen edge. */}
      <div className="grid items-center md:grid-cols-[1fr_auto]">
        <div className="flex flex-col items-start gap-[22px] px-5 py-12 sm:px-8 lg:py-[72px] xl:pl-[max(4rem,calc((100vw-90rem)/2+4rem))]">
          <p className="label-caps text-gold">Grace Arena Ministries / Nairobi, Kenya</p>
          <h1 className="font-serif text-[clamp(3rem,5.55vw,5rem)] leading-[1.07] tracking-display">
            When We Pray,
            <br />
            Testimonies
            <br />
            Follow.
          </h1>
          <p className="text-[17px] leading-[25px] text-pale">
            A church family centered on prayer, the Word and life together.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <ButtonLink to="/visit" variant="gold" icon={ArrowRight}>
              Plan your visit
            </ButtonLink>
            <ButtonLink to={`${YOUTUBE_CHANNEL}/live`} variant="outline-light" icon={Play}>
              Watch live
            </ButtonLink>
          </div>
          <ButtonLink to="/prayer/request" variant="white">
            Request prayer
          </ButtonLink>
        </div>
        <div>
          <img
            src={portrait}
            alt="Apostle David Owusu preaching at Grace Arena"
            width={968}
            height={1280}
            fetchPriority="high"
            className="mx-auto h-auto w-full max-w-[480px] md:w-[340px] lg:w-[440px] xl:w-[500px]"
          />
        </div>
      </div>
    </section>
  );
}

function UpcomingEvents() {
  const { status, items } = useContent("events");
  return (
    <Section
      tone="ivory"
      eyebrow="What’s on"
      title="Gather with Grace Arena."
      intro="Explore upcoming events or revisit recent gatherings."
    >
      {status === "error" ? (
        <ContentError what="events" />
      ) : (
        <CardGrid>
          {status === "loading" ? (
            <EventCardSkeletons />
          ) : (
            sortEvents(items)
              .slice(0, 3)
              .map((event) => <EventCard key={event.id} event={event} />)
          )}
        </CardGrid>
      )}
    </Section>
  );
}

export default function Home() {
  usePageMeta("");
  return (
    <>
      <Hero />

      <section className="bg-ivory">
        <div className="container-page flex flex-col gap-3 py-[22px]">
          <h2 className="label-caps text-muted">Find your next step</h2>
          <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-6">
            {nextSteps.map(({ label, to, icon: Icon }) => (
              <li key={label}>
                <Link
                  to={to}
                  className="flex min-h-11 items-center gap-2 text-sm leading-5 font-semibold underline-offset-4 hover:underline"
                >
                  <Icon size={20} strokeWidth={1.65} absoluteStrokeWidth aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section>
        <div className="grid gap-7 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-3.5">
            <p className="label-caps text-muted">Welcome home</p>
            <h2 className="font-serif text-[34px] leading-[1.11] tracking-display lg:text-[45px]">
              A people of prayer, purpose and power.
            </h2>
            <p className="text-base leading-[23px] text-muted">
              We are a Bible-centered, Christ-honoring, Spirit-empowered ministry where
              lives are transformed through prayer, prophetic insight, and the practical
              teaching of God’s Word.
            </p>
            <ButtonLink to="/about" variant="outline" icon={ArrowRight}>
              Get to know us
            </ButtonLink>
          </div>
          <div className="flex flex-col gap-3.5 self-start bg-ivory p-6">
            <h3 className="label-caps text-muted">What connects us</h3>
            <ol className="flex flex-col">
              {values.map((value, index) => (
                <li
                  key={value}
                  className="flex gap-2 border-t border-line py-3.5 text-base leading-[23px] font-semibold"
                >
                  <span aria-hidden="true">0{index + 1}</span> {value}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <Section tone="ivory">
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,340px)_1fr] lg:gap-10">
          <img
            src={portrait}
            alt=""
            width={968}
            height={1280}
            loading="lazy"
            className="h-auto w-full"
          />
          <div className="flex flex-col items-start gap-3.5 lg:py-6">
            <p className="label-caps text-muted">Leadership</p>
            <h2 className="font-serif text-[34px] leading-[1.11] tracking-display lg:text-[46px]">
              Meet Apostle David Owusu
            </h2>
            <p className="text-base leading-[23px] text-muted">
              Founder of David Owusu Ministries and the visionary behind Grace Arena
              Ministries.
            </p>
            <ButtonLink to="/leadership/apostle-david-owusu" icon={ArrowRight}>
              Meet Apostle David
            </ButtonLink>
            <ButtonLink to="/sermons" variant="text" icon={ArrowRight}>
              Explore sermons
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section
        eyebrow="Gather with us"
        title="Make time for what matters."
        intro="Join us in Nairobi and take your next step with Grace Arena."
      >
        <CardGrid>
          <Card
            icon={Calendar}
            title="Sunday services"
            action={{ label: "Plan your visit", to: "/locations" }}
          >
            {GATHERINGS.sunday}
          </Card>
          <Card
            icon={Calendar}
            title="Weekly Kesha"
            action={{ label: "Plan your visit", to: "/locations" }}
          >
            {GATHERINGS.kesha}
          </Card>
          <Card
            icon={Calendar}
            title="New Believers Class"
            action={{ label: "Explore classes", to: "/membership" }}
          >
            {GATHERINGS.newBelievers}
          </Card>
        </CardGrid>
      </Section>

      <Section
        tone="navy"
        eyebrow="Watch & listen"
        title="The Word, wherever you are."
        intro="Watch recent messages from Grace Arena."
      >
        <article className="grid bg-white text-navy md:grid-cols-[44%_1fr]">
          <Embed
            src={youtubeEmbed(FEATURED_SERMON.videoId)}
            title="Play message"
            provider="YouTube"
            className="aspect-video md:aspect-auto md:min-h-[250px]"
          />
          <div className="flex flex-col items-start gap-3 p-6">
            <p className="label-caps text-muted">Featured broadcast</p>
            <h3 className="font-serif text-[28px] leading-[1.13] lg:text-[32px]">
              {FEATURED_SERMON.title}
            </h3>
            <p className="text-sm leading-5 text-muted">{FEATURED_SERMON.speaker}</p>
            <ButtonLink to={`/sermons/${FEATURED_SERMON.slug}`} icon={Play}>
              Watch message
            </ButtonLink>
            <ButtonLink to="/sermons" variant="text" icon={ArrowRight}>
              Browse sermons
            </ButtonLink>
          </div>
        </article>
      </Section>

      <UpcomingEvents />

      <Section
        tone="wine"
        eyebrow="Prayer Centre"
        title={
          <>
            You are not alone.
            <br />
            Let us pray with you.
          </>
        }
        intro="Share a private request, book a spiritual guidance appointment or explore counselling support."
      >
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/prayer/request" variant="gold">
            Request prayer
          </ButtonLink>
          <ButtonLink to="/spiritual-guidance" variant="outline-light">
            Spiritual guidance
          </ButtonLink>
          <ButtonLink to="/counselling" variant="outline-light">
            Counselling
          </ButtonLink>
          <ButtonLink to="/testimonies/share" variant="outline-light">
            Share testimony
          </ButtonLink>
        </div>
      </Section>

      <Declarations />

      <Section
        eyebrow="Stories of faith"
        title="Share what God has done."
        intro="Stories appear here only after consent and ministry review."
      >
        <Notice icon={Heart} title="Your story could encourage someone">
          Personal stories will only appear with the author’s permission.
        </Notice>
        <div>
          <ButtonLink
            to="/testimonies/share" variant="outline" icon={ArrowRight}>
            Share a testimony
          </ButtonLink>
        </div>
      </Section>

      <Section
        tone="ivory"
        eyebrow="Connect / Grow / Serve / Expand"
        title="Find your place."
        intro="Discover ministries and take the next step in community."
      >
        <CardGrid>
          <Card title="GAM Care" action={{ label: "See GAM Care", to: "/care" }}>
            Compassion and outreach beyond the walls of the church.
          </Card>
          <Card title="Discipleship" action={{ label: "See membership", to: "/membership" }}>
            Membership classes for new and aspiring members.
          </Card>
          <Card title="Serve together" action={{ label: "See ministries", to: "/ministries" }}>
            Explore department and volunteer opportunities.
          </Card>
        </CardGrid>
      </Section>

      <Section
        eyebrow="The GAM Shop"
        title="Take the message with you."
        intro="Explore books, apparel and accessories from Grace Arena."
      >
        <CardGrid>
          <Card icon={Book} title="Books" action={{ label: "Explore books", to: "/shop/catalogue?category=books" }}>
            Explore teaching and devotional resources.
          </Card>
          <Card icon={ShoppingBag} title="Apparel" action={{ label: "Explore apparel", to: "/shop/catalogue?category=apparel" }}>
            Browse clothing and find your size.
          </Card>
          <Card icon={Heart} title="Accessories" action={{ label: "Explore accessories", to: "/shop/catalogue?category=accessories" }}>
            Explore items for everyday use.
          </Card>
        </CardGrid>
      </Section>

      <Section
        tone="navy"
        eyebrow="Giving & partnership"
        title="Give with purpose."
        intro="Support worship, discipleship and outreach through the ministry’s giving and partnership options."
      >
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/giving" variant="gold">
            Give
          </ButtonLink>
          <ButtonLink to="/giving" variant="outline-light">
            Become a partner
          </ButtonLink>
        </div>
      </Section>

      <Newsletter />
    </>
  );
}
