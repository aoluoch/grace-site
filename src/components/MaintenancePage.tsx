import { Wrench } from "lucide-react";
import logo from "../assets/fav.png";
import { maintenanceConfig } from "../lib/maintenance";

const SITE_NAME = "Grace Arena Ministries";

function formatDate(date: Date) {
  return date.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatWindow(start: Date | null, end: Date | null) {
  if (start && end) return `${formatDate(start)} – ${formatDate(end)}`;
  if (start) return `Starting ${formatDate(start)}`;
  if (end) return `We expect to be back ${formatDate(end)}`;
  return null;
}

/** Full-screen page shown in place of the whole site during maintenance. */
export default function MaintenancePage() {
  const { title, message, start, end } = maintenanceConfig;
  const timeWindow = formatWindow(start, end);

  return (
    <main
      role="alert"
      className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-[#202163] via-[#2a2b7a] to-[#15164a] px-6 py-12 text-white"
    >
      <div className="flex max-w-2xl flex-col items-center text-center">
        <img
          src={logo}
          alt={SITE_NAME}
          className="mb-8 h-24 w-24 rounded-full bg-white p-2 shadow-lg"
        />
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#B38E34] bg-[#B38E34]/15">
          <Wrench className="h-10 w-10 animate-pulse text-[#B38E34]" aria-hidden="true" />
        </div>
        <h1 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mb-4 text-xl font-semibold text-[#E3C77A] sm:text-2xl">
          Thank you for visiting {SITE_NAME}!
        </p>
        <p className="text-base leading-relaxed text-white/90 sm:text-lg">{message}</p>
        {timeWindow && (
          <p className="mt-6 rounded-full bg-[#B38E34] px-5 py-2 text-sm font-semibold sm:text-base">
            {timeWindow}
          </p>
        )}
        <p className="mt-8 text-sm text-white/70">
          We appreciate your patience. God bless you, and we look forward to welcoming you back soon.
        </p>
      </div>
    </main>
  );
}
