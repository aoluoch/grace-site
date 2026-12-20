import { ChevronDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";

const control =
  "min-h-[46px] w-full rounded-md border bg-white px-3.5 py-3 text-sm leading-5 text-navy placeholder:text-muted hover:border-muted focus:border-navy disabled:opacity-50";

const border = (error?: string) => (error ? "border-danger" : "border-line");

interface Common {
  label: string;
  error?: string;
  hint?: string;
}

function Wrapper({
  id,
  label,
  error,
  hint,
  children,
}: Common & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-[7px]">
      <label htmlFor={id} className="text-[13px] leading-[19px] font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-note`} className="text-xs leading-[17px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-note`} className="text-xs leading-[17px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, { error, hint }: Pick<Common, "error" | "hint">) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hint ? `${id}-note` : undefined,
});

export function TextField({
  label,
  error,
  hint,
  ...props
}: Common & Omit<ComponentProps<"input">, "id" | "className">) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <input id={id} className={`${control} ${border(error)}`} {...describe(id, { error, hint })} {...props} />
    </Wrapper>
  );
}

export function PasswordField({
  label,
  error,
  hint,
  ...props
}: Common & Omit<ComponentProps<"input">, "id" | "className" | "type">) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${control} ${border(error)} pr-16`}
          {...describe(id, { error, hint })}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-pressed={visible}
          aria-label={`Show ${label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 px-4 text-[13px] font-semibold"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </Wrapper>
  );
}

export function TextArea({
  label,
  error,
  hint,
  ...props
}: Common & Omit<ComponentProps<"textarea">, "id" | "className">) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <textarea
        id={id}
        rows={4}
        className={`${control} ${border(error)} min-h-[104px]`}
        {...describe(id, { error, hint })}
        {...props}
      />
    </Wrapper>
  );
}

export function SelectField({
  label,
  error,
  hint,
  children,
  ...props
}: Common & Omit<ComponentProps<"select">, "id" | "className">) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <select
          id={id}
          className={`${control} ${border(error)} appearance-none pr-10`}
          {...describe(id, { error, hint })}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
        />
      </div>
    </Wrapper>
  );
}

export function Checkbox({
  label,
  error,
  ...props
}: { label: ReactNode; error?: string } & Omit<
  ComponentProps<"input">,
  "id" | "className" | "type"
>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex min-h-8 items-start gap-2.5 py-1 text-[13px] leading-[19px]">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-navy"
          {...describe(id, { error })}
          {...props}
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-note`} className="text-xs leading-[17px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const Options = ({ values }: { values: readonly string[] | Record<string, string> }) =>
  (Array.isArray(values) ? values.map((value) => [value, value]) : Object.entries(values)).map(
    ([value, label]) => (
      <option key={value} value={value}>
        {label}
      </option>
    ),
  );
