import { usePageMeta } from "../hooks/usePageMeta";
import { ButtonLink } from "./ui/Button";
import { PageHeader } from "./ui/PageHeader";

const states = {
  notFound: {
    title: "This page isn’t available",
    intro: "The page may have moved or the link may be out of date.",
    action: { label: "Search Grace Arena", to: "/search" },
  },
  offline: {
    title: "You’re offline",
    intro: "Reconnect to the internet, then refresh this page.",
    action: { label: "Return to home", to: "/" },
  },
  error: {
    title: "We couldn’t load this page",
    intro: "Check your connection and try again.",
    action: { label: "Return to home", to: "/" },
  },
};

export function SystemState({ state }: { state: keyof typeof states }) {
  const { title, intro, action } = states[state];
  usePageMeta(title);
  return (
    <>
      <PageHeader eyebrow="Grace Arena" title={title} intro={intro} />
      <div className="container-page py-10">
        <ButtonLink to={action.to}>{action.label}</ButtonLink>
      </div>
    </>
  );
}
