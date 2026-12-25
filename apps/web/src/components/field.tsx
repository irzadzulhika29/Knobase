import { ChevronDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";

export const controlClass =
  "w-full rounded-lg bg-surface px-3.5 text-ink ring-1 ring-inset ring-field placeholder:text-muted focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-accent-deep disabled:bg-wash disabled:text-muted";

type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (control: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
};

export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-[13px] ${error ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

type Shared = Pick<FieldProps, "label" | "hint" | "error">;

export function TextField({ label, hint, error, className = "", ...rest }: Shared & ComponentProps<"input">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => <input {...rest} {...control} className={`${controlClass} h-11 ${className}`} />}
    </Field>
  );
}

export function TextArea({ label, hint, error, className = "", ...rest }: Shared & ComponentProps<"textarea">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => <textarea {...rest} {...control} className={`${controlClass} field-sizing-content min-h-24 py-2.5 ${className}`} />}
    </Field>
  );
}

export function SelectField({ label, hint, error, children, ...rest }: Shared & ComponentProps<"select">) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <span className="relative block">
          <select {...rest} {...control} className={`${controlClass} h-11 appearance-none pr-10`}>
            {children}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        </span>
      )}
    </Field>
  );
}
