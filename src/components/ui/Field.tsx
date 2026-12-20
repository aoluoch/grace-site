import { ChevronDown } from "lucide-react";
import { type ComponentProps, useId } from "react";

const control =
  "min-h-[46px] w-full rounded-md border border-line bg-white px-3.5 py-3 text-sm leading-5 text-navy placeholder:text-muted hover:border-muted focus:border-navy";

const labelClass = "text-[13px] leading-[19px] font-semibold";

type Labelled = { label: string };

export function TextField({
  label,
  ...props
}: Labelled & Omit<ComponentProps<"input">, "id" | "className">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} className={control} {...props} />
    </div>
  );
}

export function SelectField({
  label,
  children,
  ...props
}: Labelled & Omit<ComponentProps<"select">, "id" | "className">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <select id={id} className={`${control} appearance-none pr-10`} {...props}>
          {children}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
        />
      </div>
    </div>
  );
}
