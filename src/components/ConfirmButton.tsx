import * as Dialog from "@radix-ui/react-dialog";
import { type ReactNode, useState } from "react";
import { FormProblem } from "./Form";
import { Button } from "./ui/Button";

/** A button that asks first. `onConfirm` returns an error message, or null. */
export function ConfirmButton({
  label,
  title,
  children,
  confirmLabel,
  onConfirm,
  primary = false,
}: {
  label: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<string | null>;
  /** Shows the trigger as the page's main button. */
  primary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const confirm = async () => {
    setPending(true);
    const error = await onConfirm();
    setPending(false);
    setProblem(error);
    if (!error) setOpen(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setProblem(null);
      }}
    >
      <Dialog.Trigger asChild>
        {primary ? (
          <Button>{label}</Button>
        ) : (
          <button type="button" className="min-h-11 self-start text-[13px] font-semibold underline-offset-4 hover:underline">
            {label}
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-dark/60" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg bg-white p-6 text-navy">
          <Dialog.Title className="font-serif text-2xl leading-tight">{title}</Dialog.Title>
          <Dialog.Description asChild>
            <div className="text-sm leading-5 text-muted">{children}</div>
          </Dialog.Description>
          <FormProblem message={problem} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirm} disabled={pending}>
              {pending ? "Please wait…" : confirmLabel}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Go back
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
