import { Link } from "react-router-dom";
import { CONTACT, telHref } from "../lib/siteContent";
import { LEGAL_LINKS, SITE_MAP } from "../lib/siteMap";
import { Logo } from "./Logo";

const link = "underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className="bg-dark text-white">
      <div className="container-page flex flex-col gap-8 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[1.4fr_repeat(6,1fr)]">
          <div className="flex max-w-80 flex-col items-start gap-2.5 sm:col-span-2 lg:col-span-4 xl:col-span-1">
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
          {SITE_MAP.map((group) => (
            <nav key={group.to} aria-label={group.label} className="flex flex-col gap-2.5">
              <h2 className="label-caps text-gold">{group.label}</h2>
              {group.links.map(({ label, to }) => (
                <Link key={to} to={to} className={`text-[13px] leading-[19px] font-medium ${link}`}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="flex flex-col justify-between gap-4 border-t border-muted pt-8 text-xs leading-[17px] text-pale sm:flex-row">
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
            <p>© {new Date().getFullYear()} Grace Arena Ministries. All rights reserved.</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {LEGAL_LINKS.map(({ label, to }) => (
                <li key={to}><Link to={to} className={link}>{label}</Link></li>
              ))}
            </ul>
          </div>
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
