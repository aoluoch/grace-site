import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { dismiss, type Toast, useToasts } from "../lib/toast";

const LOOK = {
  success: { icon: CircleCheck, bar: "border-l-success", color: "text-success" },
  info: { icon: Info, bar: "border-l-navy", color: "text-navy" },
  warning: { icon: TriangleAlert, bar: "border-l-gold", color: "text-[#8a6a2c]" },
  error: { icon: CircleAlert, bar: "border-l-danger", color: "text-danger" },
};

function Item({ item }: { item: Toast }) {
  const [paused, setPaused] = useState(false);
  const { icon: Icon, bar, color } = LOOK[item.tone];

  // Pauses while the pointer or keyboard focus is on it, so it can be read.
  useEffect(() => {
    if (item.duration === null || paused) return;
    const timer = window.setTimeout(() => dismiss(item.id), item.duration);
    return () => window.clearTimeout(timer);
  }, [item, paused]);

  return (
    <li
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`toast-in pointer-events-auto flex gap-3 rounded-lg border border-l-4 border-line bg-white p-4 text-navy shadow-[0_10px_30px_rgba(20,36,60,0.18)] ${bar}`}
    >
      <Icon size={20} aria-hidden="true" className={`mt-0.5 shrink-0 ${color}`} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm leading-5 font-semibold">{item.title}</p>
        {item.body && <p className="text-[13px] leading-[19px] text-muted">{item.body}</p>}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.onClick();
              dismiss(item.id);
            }}
            className="mt-1 self-start rounded-[5px] bg-navy px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-dark"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(item.id)}
        aria-label="Dismiss notification"
        className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-[5px] text-muted hover:bg-mist hover:text-navy"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </li>
  );
}

/** Notifications in the corner of the screen, announced to screen readers. */
export function Toaster() {
  const toasts = useToasts();
  const urgent = toasts.filter(({ tone }) => tone === "error" || tone === "warning");
  const calm = toasts.filter(({ tone }) => tone === "success" || tone === "info");
  const list = "pointer-events-none flex flex-col gap-2.5";
  return (
    <div className="fixed inset-x-3 bottom-3 z-[60] flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px]">
      <ol role="alert" aria-label="Important notifications" className={list}>
        {urgent.map((item) => <Item key={item.id} item={item} />)}
      </ol>
      <ol role="status" aria-label="Notifications" className={list}>
        {calm.map((item) => <Item key={item.id} item={item} />)}
      </ol>
    </div>
  );
}
