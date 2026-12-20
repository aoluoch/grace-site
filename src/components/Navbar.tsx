import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Book,
  Calendar,
  Heart,
  HeartHandshake,
  Home,
  type LucideIcon,
  Menu,
  Play,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../lib/cart";
import { YOUTUBE_CHANNEL } from "../lib/siteContent";
import { Logo } from "./Logo";
import { ButtonLink } from "./ui/Button";

const links: { label: string; to: string; icon: LucideIcon }[] = [
  { label: "Home", to: "/", icon: Home },
  { label: "About Us", to: "/about", icon: Book },
  { label: "Ministries", to: "/ministries", icon: Heart },
  { label: "Watch & Listen", to: "/sermons", icon: Play },
  { label: "Events", to: "/events", icon: Calendar },
  { label: "Prayer Centre", to: "/prayer", icon: Heart },
  { label: "Professional Help", to: "/professional-help", icon: HeartHandshake },
  { label: "GAM Shop", to: "/shop", icon: ShoppingBag },
];

const iconButton =
  "flex size-11 items-center justify-center rounded-[5px] transition-colors hover:bg-mist";

function CartLink() {
  const count = useCart().reduce((sum, { quantity }) => sum + quantity, 0);
  return (
    <Link
      to="/cart"
      className={`relative ${iconButton}`}
      aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
    >
      <ShoppingBag size={20} aria-hidden="true" />
      {count > 0 && (
        <span aria-hidden="true" className="absolute top-1 right-0.5 min-w-[18px] rounded-full bg-wine px-1 text-center text-[11px] leading-[18px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={`${iconButton} xl:hidden`} aria-label="Open menu">
        <Menu size={20} aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 overflow-y-auto bg-ivory px-5 py-4 text-navy"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="label-caps text-muted">Grace Arena / Menu</Dialog.Title>
            <Dialog.Close className={iconButton} aria-label="Close menu">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav aria-label="Main" className="mt-2 flex flex-col">
            {[...links, { label: "My account", to: "/account", icon: User }, { label: "Give", to: "/giving", icon: Heart }].map(
              ({ label, to, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={close}
                  className="flex min-h-14 items-center gap-3 border-b border-line text-base font-semibold"
                >
                  <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ),
            )}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Lets sticky panels below the header know how tall it is. */
function useHeaderHeight() {
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const publish = () =>
      document.documentElement.style.setProperty("--header", `${element.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return header;
}

export function Navbar() {
  const header = useHeaderHeight();
  return (
    <>
      <div className="bg-navy text-xs leading-[17px] text-white">
        <div className="container-page flex items-center justify-between gap-4 py-2">
          <p className="font-medium">
            <span className="sm:hidden">Welcome to Grace Arena Kenya</span>
            <span className="hidden sm:inline">GRACE ARENA KENYA / Bungoma Road, Nairobi</span>
          </p>
          <a
            href={`${YOUTUBE_CHANNEL}/live`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-semibold underline-offset-4 hover:underline"
          >
            Watch live <span aria-hidden="true">↗</span>
            <span className="sr-only"> on YouTube (opens in a new tab)</span>
          </a>
        </div>
      </div>
      <header ref={header} className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="container-page flex items-center justify-between gap-4 py-2.5">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-4 xl:flex 2xl:gap-[23px]">
            {links.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `py-3 text-[13px] leading-[19px] font-semibold whitespace-nowrap underline-offset-8 hover:underline ${
                    isActive ? "underline decoration-gold decoration-2" : ""
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-0.5">
            <Link to="/search" className={iconButton} aria-label="Search">
              <Search size={20} aria-hidden="true" />
            </Link>
            {/* On phones the account link is in the menu, to leave room for the cart. */}
            <div className="hidden sm:block">
              <Link to="/account" className={iconButton} aria-label="My account">
                <User size={20} aria-hidden="true" />
              </Link>
            </div>
            <CartLink />
            <div className="hidden lg:block">
              <ButtonLink to="/giving">Give</ButtonLink>
            </div>
            <MobileMenu />
          </div>
        </div>
      </header>
    </>
  );
}
