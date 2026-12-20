import { swatch } from "../lib/shop";

/** A small round sample of a colour, with a border so white still shows. */
export function Swatch({ colour, size = 16 }: { colour: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full border border-black/15"
      style={{ width: size, height: size, background: swatch(colour) }}
    />
  );
}
