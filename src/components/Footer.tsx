import { Link } from "react-router-dom";
import { CONTACT, telHref } from "../lib/siteContent";
import { Logo } from "./Logo";

const groups = [
  {
    title: "Ministry",
    links: [
      { label: "About us", to: "/about" },
      { label: "Locations & contact", to: "/contact" },
      { label: "Events", to: "/events" },
      { label: "Announcements", to: "/announcements" },
    ],
  },
  {
    title: "Connect",
    links: [
      { label: "Prayer Centre", to: "/prayer" },
      { label: "Professional help", to: "/professional-help" },
      { label: "Watch & listen", to: "/sermons" },
      { label: "Membership", to: "/membership" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "GAM Shop", to: "/shop" },
      { label: "Giving", to: "/giving" },
      { label: "Privacy policy", to: "/privacy-policy" },
      { label: "Terms", to: "/terms" },
    ],
  },
];

const link = "underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className="bg-dark text-white">
      <div className="container-page flex flex-col gap-8 py-12">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="flex max-w-80 flex-col items-start gap-2.5">
            <Logo dark />
            <address className="text-[13px] leading-[19px] text-pale not-italic">
              {CONTACT.address}
              <br />
              <a href={telHref(CONTACT.phone)} className={link}>
                {CONTACT.phone}
              </a>{" "}
              ·{" "}
              <a href={`mailto:${CONTACT.email}`} className={link}>
                {CONTACT.email}
              </a>
            </address>
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
              <h2 className="label-caps text-gold">{group.title}</h2>
              {group.links.map(({ label, to }) => (
                <Link key={to} to={to} className={`text-[13px] leading-[19px] font-medium ${link}`}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-col justify-between gap-4 border-t border-muted pt-8 text-xs leading-[17px] text-pale sm:flex-row">
          <p>© {new Date().getFullYear()} Grace Arena Ministries. All rights reserved.</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {CONTACT.socials.map(({ name, href }) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noreferrer" className={link}>
                  {name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
