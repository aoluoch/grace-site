import { Link } from "react-router-dom";
import logo from "../assets/fav.png";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Grace Arena Ministries home">
      <img
        src={logo}
        alt=""
        width={58}
        height={38}
        className={`h-[38px] w-[58px] object-contain ${dark ? "rounded-full bg-white px-1.5 py-1" : ""}`}
      />
      <span className="flex flex-col whitespace-nowrap">
        <span className={`text-[15px] leading-[22px] font-bold ${dark ? "text-white" : ""}`}>
          GRACE ARENA
        </span>
        <span className={`label-caps ${dark ? "text-gold" : "text-muted"}`}>Ministries</span>
      </span>
    </Link>
  );
}
