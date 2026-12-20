import { Brain, CalendarCheck, HeartHandshake, Info, Lock, MessageCircle, Phone, ShieldCheck, Sprout, Users } from "lucide-react";
import { COUNSELLING_TYPES } from "../../supabase/functions/submit/options.ts";
import { ButtonLink } from "../components/ui/Button";
import { Card, CardGrid } from "../components/ui/Card";
import { Notice } from "../components/ui/Notice";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { CARE_PHONES, telHref } from "../lib/siteContent";

const ABOUT: Record<string, { icon: typeof Brain; text: string }> = {
  "Personal counselling": { icon: MessageCircle, text: "A safe space to talk through what you are carrying." },
  "Marriage and family": { icon: Users, text: "Support for couples, parents and families through change and conflict." },
  "Youth support": { icon: Sprout, text: "Guidance for young people, with their parent or guardian involved." },
  "Grief and loss": { icon: HeartHandshake, text: "Walking with you after the loss of someone or something dear." },
  "Anxiety and emotional support": { icon: Brain, text: "Help with stress, worry and low mood, at your own pace." },
  "Something else": { icon: Info, text: "If you are not sure where your need fits, tell us and we will guide you." },
};

const STEPS = [
  { title: "Tell us what you need", text: "Send a short request online, or call the care team. Only the care team can read it." },
  { title: "We contact you", text: "A member of the professional care team gets in touch to arrange a time that suits you." },
  { title: "Meet in confidence", text: "Meet online or in person at Bungoma Road. What you share stays with the care team." },
];

export default function ProfessionalHelp() {
  usePageMeta("Professional help", "Confidential counselling and support from the Grace Arena professional care team.");
  return (
    <>
      <PageHeader
        eyebrow="GAM Care / Professional help"
        title="Professional help, in confidence."
        intro="Our professional care team offers counselling and support for life’s hardest seasons, online or in person."
      />
      <Section>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/counselling" icon={CalendarCheck}>Request counselling</ButtonLink>
          <ButtonLink to={telHref(CARE_PHONES[0])} variant="outline" icon={Phone}>Call the care team</ButtonLink>
        </div>
        <h2 className="font-serif text-[28px] leading-[1.15] tracking-display lg:text-[34px]">What we can help with</h2>
        <CardGrid>
          {COUNSELLING_TYPES.map((type) => (
            <Card key={type} icon={ABOUT[type]?.icon ?? Info} title={type}>
              {ABOUT[type]?.text}
            </Card>
          ))}
        </CardGrid>
      </Section>
      <Section tone="ivory" eyebrow="How it works" title="Three simple steps.">
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-5">
              <span className="flex size-9 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{index + 1}</span>
              <h3 className="font-serif text-[23px] leading-[26px]">{step.title}</h3>
              <p className="text-sm leading-5 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Your privacy and safety">
        <div className="grid gap-4 md:grid-cols-3">
          <Notice icon={Lock} title="Confidential">
            Requests are stored separately from everything else. Only the care team can open them, and every time they do is recorded.
          </Notice>
          <Notice icon={Phone} title="Call the care team">
            {CARE_PHONES.map((phone) => (
              <a key={phone} href={telHref(phone)} className="block py-1 font-semibold text-navy underline-offset-4 hover:underline">{phone}</a>
            ))}
          </Notice>
          <Notice icon={ShieldCheck} title="Not an emergency service">
            If you or someone else is in immediate danger, contact local emergency services straight away.
          </Notice>
        </div>
      </Section>
    </>
  );
}
