/** Typed, built-in content blocks that are not managed in Contentful. */

/* ------------------------- Giving details ------------------------- */

export interface GivingEntry {
  label: string;
  value: string;
}

export interface GivingBlock {
  region: string;
  entries: GivingEntry[];
}

export interface GivingContent {
  title: string;
  blocks: GivingBlock[];
  sideEntries: GivingEntry[];
}

export const GIVING: GivingContent = {
  title: "DOM PAYMENT DETAILS",
  blocks: [
    {
      region: "USA",
      entries: [
        { label: "CASHPAPP", value: "$GRACEHOUR1" },
        { label: "ZELLE", value: "4697567320" },
        { label: "ACC. NAME", value: "DOM INTERNATIONAL USA" },
      ],
    },
    {
      region: "UK",
      entries: [
        { label: "ACC. NO", value: "10460241" },
        { label: "SC", value: "60-02-63" },
        { label: "NAME", value: "DAVID OWUSU MINISTRIES" },
      ],
    },
  ],
  sideEntries: [
    { label: "PAYBILL (KENYA)", value: "919143" },
    { label: "ACC. NAME", value: "SEED / TITHE" },
    { label: "PAYBILL (KENYA)", value: "7194870" },
    { label: "ACC. NAME", value: "SEED / TITHE" },
    { label: "WAVE / WORLD REMIT / MPESA", value: "+254 799 403 242" },
    { label: "ZAMBIA MOMO", value: "0975 904 802" },
    { label: "MOMO (GHANA)", value: "0550 738 873" },
    { label: "PAYPAL", value: "david.kowusu@gmail.com" },
  ],
};

/* ------------------------- Contact & social ----------------------- */

export interface SocialLink {
  name: string;
  href: string;
}

export interface ContactContent {
  phone: string;
  email: string;
  address: string;
  website: string;
  socials: SocialLink[];
}

export const CONTACT: ContactContent = {
  phone: "0759 212574",
  email: "gracearenakenya@gmail.com",
  address: "Bungoma Road, off Baricho Road, Nairobi, Kenya",
  website: "gracearenaministries.org",
  socials: [
    {
      name: "Facebook",
      href: "https://www.facebook.com/profile.php?id=100088590864652",
    },
    { name: "YouTube", href: "https://www.youtube.com/@prophetdavidowusu4328" },
    { name: "Instagram", href: "https://www.instagram.com/prophdavidowusu/" },
    {
      name: "TikTok",
      href: "https://www.tiktok.com/discover/prophet-david-owusu?lang=en",
    },
  ],
};

export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;

/** Professional care team, reached by phone or at the Information Desk. */
export const CARE_PHONES = ["0714124065", "0796374792"];

export const YOUTUBE_CHANNEL = "https://www.youtube.com/@prophetdavidowusu4328";

/* ------------------------- Gatherings ----------------------------- */

export const GATHERINGS = {
  sunday: "8:00–10:00 AM, 10:30 AM–12:30 PM and 2:00–5:00 PM EAT.",
  kesha: "Fridays, except the last Friday of the month · 9:00 PM–dawn EAT",
  newBelievers: "Sundays · 12:15–1:15 PM EAT · Youth Church, Bungoma Road",
  discipleship: "Thursdays · 8:00–9:00 PM EAT · Online on Zoom",
};

/* ------------------------- Featured sermon ------------------------ */

export const FEATURED_SERMON = {
  title: "GAM Kenya | Prophetic Kesha",
  speaker: "Apostle David Owusu",
  slug: "gam-kenya-prophetic-kesha",
  videoId: "zqJ-93mQwKo",
};

export const youtubeEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`;
