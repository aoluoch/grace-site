import { Link } from "react-router-dom";

export interface Tab {
  label: string;
  /** Where the tab leads, usually the same page with a different filter. */
  to: string;
  count?: number;
  current: boolean;
}

/** A row of filter links that shows which one is in use. Scrolls sideways on small screens. */
export function Tabs({ label, tabs, tone = "light" }: { label: string; tabs: Tab[]; tone?: "light" | "ivory" }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <Link
              to={tab.to}
              aria-current={tab.current ? "page" : undefined}
              className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 px-3.5 text-[13px] font-semibold whitespace-nowrap ${
                tab.current ? "border-navy text-navy" : `border-transparent text-muted hover:text-navy ${tone === "ivory" ? "hover:bg-white" : "hover:bg-mist"}`
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={`rounded-full px-2 text-[11px] leading-[18px] ${tab.current ? "bg-navy text-white" : "bg-mist text-muted"}`}>{tab.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
