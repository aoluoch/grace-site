import {
  Book,
  Calendar,
  HandCoins,
  Heart,
  Home,
  type LucideIcon,
  Play,
  ShoppingBag,
} from "lucide-react";

export interface SiteLink {
  label: string;
  to: string;
  /** A few words shown under the link in the menus. */
  note?: string;
}

export interface SiteGroup {
  label: string;
  /** Where the group's own heading goes, and which pages count as inside it. */
  to: string;
  icon: LucideIcon;
  links: SiteLink[];
}

/** Every public page, grouped the same way in the header menu, the phone menu and the footer. */
export const SITE_MAP: SiteGroup[] = [
  {
    label: "About Us",
    to: "/about",
    icon: Book,
    links: [
      { label: "About Grace Arena", to: "/about", note: "Our story, beliefs and values" },
      { label: "Leadership", to: "/leadership", note: "Apostle David Owusu and the team" },
      { label: "Ministries", to: "/ministries", note: "Find your place to serve" },
      { label: "Membership & classes", to: "/membership", note: "Discipleship and new believers" },
      { label: "GAM Roadmap", to: "/roadmap", note: "Connect, grow, serve, expand" },
      { label: "Services & locations", to: "/locations", note: "Service times and directions" },
      { label: "Contact us", to: "/contact", note: "Call, email or visit" },
    ],
  },
  {
    label: "Watch & Listen",
    to: "/sermons",
    icon: Play,
    links: [
      { label: "Sermons", to: "/sermons", note: "Recent messages" },
      { label: "Watch live", to: "/live", note: "Join services as they happen" },
      { label: "Devotionals", to: "/devotionals", note: "Daily reading and reflection" },
      { label: "Media library", to: "/media", note: "Audio, video and teaching" },
      { label: "Gallery", to: "/gallery", note: "Photos from church life" },
      { label: "Testimonies", to: "/testimonies", note: "Stories of what God has done" },
    ],
  },
  {
    label: "Events",
    to: "/events",
    icon: Calendar,
    links: [
      { label: "All events", to: "/events", note: "What’s coming up" },
      { label: "Announcements", to: "/announcements", note: "News from the church" },
      { label: "Plan your visit", to: "/visit", note: "Tell us you’re coming" },
    ],
  },
  {
    label: "Prayer & Care",
    to: "/prayer",
    icon: Heart,
    links: [
      { label: "Prayer Centre", to: "/prayer", note: "Prayer, declarations and support" },
      { label: "Request prayer", to: "/prayer/request", note: "Send a private prayer request" },
      { label: "Spiritual guidance", to: "/spiritual-guidance", note: "Book an appointment" },
      { label: "Professional help", to: "/professional-help", note: "Confidential counselling" },
      { label: "Request counselling", to: "/counselling", note: "Ask the care team to contact you" },
      { label: "GAM Care", to: "/care", note: "Food drive and outreach" },
      { label: "Share a testimony", to: "/testimonies/share", note: "Tell us what God has done" },
    ],
  },
  {
    label: "GAM Shop",
    to: "/shop",
    icon: ShoppingBag,
    links: [
      { label: "Shop home", to: "/shop", note: "Books, apparel and more" },
      { label: "All products", to: "/shop/catalogue", note: "Browse and filter everything" },
      { label: "Books", to: "/shop/catalogue?category=books", note: "Teachings by Apostle David Owusu and Rev. Eunice" },
      { label: "Apparel", to: "/shop/catalogue?category=apparel", note: "T-shirts in many sizes and colours" },
      { label: "Accessories", to: "/shop/catalogue?category=accessories", note: "Caps, rubber bands and more" },
      { label: "Wishlist", to: "/wishlist", note: "Items you saved" },
      { label: "Cart", to: "/cart", note: "Review and check out" },
      { label: "Delivery & returns", to: "/shop/policies", note: "Shop policies" },
    ],
  },
  {
    label: "Give",
    to: "/giving",
    icon: HandCoins,
    links: [
      { label: "Ways to give", to: "/giving", note: "Paybill, bank and online" },
      { label: "Give online", to: "/giving/online", note: "Card or M-Pesa, in a few steps" },
    ],
  },
];

export const HOME_LINK = { label: "Home", to: "/", icon: Home };

export const LEGAL_LINKS: SiteLink[] = [
  { label: "Search", to: "/search" },
  { label: "Privacy policy", to: "/privacy-policy" },
  { label: "Terms", to: "/terms" },
];

/** Whether the current page belongs to a group, so its menu can show as current. */
export function inGroup(group: SiteGroup, pathname: string) {
  return group.links.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`));
}
