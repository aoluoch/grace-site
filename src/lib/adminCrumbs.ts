/** Names for each part of an admin address, used for the breadcrumb trail. */
const SECTION_NAMES: Record<string, string> = {
  admin: "Overview",
  content: "Ministry CMS",
  requests: "Requests",
  "professional-help": "Professional help",
  appointments: "Appointments",
  media: "Media",
  events: "Events",
  shop: "GAM Shop",
  products: "Products",
  categories: "Categories",
  stock: "Stock",
  orders: "Orders",
  reviews: "Reviews",
  import: "Import products",
  settings: "Store settings",
  finance: "Finance",
  communications: "Communications",
  roles: "Roles & permissions",
  audit: "Audit log",
};

/** What a single record is called, by the list it belongs to: [existing, new]. */
const RECORD_NAMES: Record<string, [string, string]> = {
  products: ["Edit product", "Add product"],
  orders: ["Order", "Order"],
  requests: ["Request", "Request"],
  media: ["Edit item", "Add item"],
  events: ["Event", "Event"],
  communications: ["Edit message", "New message"],
};

/** Turns an admin address into a trail of named links, from Overview to the current page. */
export function crumbsFor(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  return parts.map((part, index) => {
    const to = `/${parts.slice(0, index + 1).join("/")}`;
    const record = RECORD_NAMES[parts[index - 1] ?? ""];
    const label = SECTION_NAMES[part] ?? (record ? record[part === "new" ? 1 : 0] : part);
    return { label, to };
  });
}
