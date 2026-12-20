import type { ReactNode } from "react";
import portrait from "../assets/apostle-david-owusu.jpg";

export function AuthPage({
  eyebrow = "One Grace Arena account",
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-ivory">
      <div className="container-page grid items-start gap-7 py-10 lg:grid-cols-[1fr_455px] lg:py-[46px]">
        <div className="flex flex-col gap-3.5 bg-white p-5 sm:p-7">
          <p className="label-caps text-muted">{eyebrow}</p>
          <h1 className="font-serif text-[34px] leading-[1.12] tracking-display lg:text-[42px]">
            {title}
          </h1>
          <p className="text-base leading-[23px] text-muted">{intro}</p>
          {children}
        </div>
        <img
          src={portrait}
          alt=""
          width={455}
          height={514}
          className="hidden h-[514px] w-full object-cover lg:block"
        />
      </div>
    </section>
  );
}
