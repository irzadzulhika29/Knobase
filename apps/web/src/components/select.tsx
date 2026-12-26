"use client";
import { type KeyboardEvent, useId, useState } from "react";
import { controlClass, Field } from "./field";
import { Check, ChevronDown } from "./icons";
import { panelClass, useAnchoredPopover } from "./popover";

type Props<T extends string> = { label: string; value: T; options: readonly (readonly [value: T, name: string])[]; onChange: (value: T) => void };

/** Pengganti `<select>`, karena daftar bawaan browser tidak bisa mengikuti tampilan dashboard. Fokus tetap di tombolnya. */
export function SelectField<T extends string>({ label, value, options, onChange }: Props<T>) {
  const listId = useId();
  const { button, panel, place, closeOnScroll } = useAnchoredPopover<HTMLUListElement>({ align: "start" });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex(([id]) => id === value);

  const close = () => panel.current?.hidePopover();
  function choose(index: number) {
    const option = options[index];
    if (option && option[0] !== value) onChange(option[0]);
    close();
  }

  function onKeyDown(event: KeyboardEvent) {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (open) choose(active);
      else panel.current?.showPopover();
      return;
    }
    const last = options.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last };
    // Mengetik huruf awal melompat ke pilihan berikutnya yang cocok.
    const typed = options.map((_, step) => (active + step + 1) % options.length).find((index) => options[index]![1].toLowerCase().startsWith(key.toLowerCase()));
    const next = moves[key] ?? (key.length === 1 ? typed : undefined);
    if (next === undefined) return;
    event.preventDefault();
    if (open) setActive(next);
    else panel.current?.showPopover();
  }

  return (
    <Field label={label}>
      {(control) => (
        <>
          <button
            {...control}
            ref={button}
            type="button"
            role="combobox"
            popoverTarget={listId}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={open ? `${listId}-${active}` : undefined}
            onKeyDown={onKeyDown}
            // Di Firefox, spasi masih memicu klik saat tombolnya dilepas.
            onKeyUp={(event) => event.key === " " && event.preventDefault()}
            onBlur={close}
            className={`${controlClass} flex h-11 items-center justify-between gap-2 text-left`}
          >
            <span className="truncate">{options[selected]?.[1]}</span>
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </button>
          <ul
            ref={panel}
            id={listId}
            popover="auto"
            role="listbox"
            aria-label={label}
            onBeforeToggle={(event) => {
              setOpen(event.newState === "open");
              if (event.newState !== "open") return;
              setActive(Math.max(selected, 0));
              place();
            }}
            onToggle={(event) => {
              if (event.newState !== "open") return;
              place();
              closeOnScroll();
            }}
            onMouseDown={(event) => event.preventDefault()}
            className={panelClass}
          >
            {options.map(([id, name], index) => (
              <li
                key={id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === selected}
                onMouseMove={() => index !== active && setActive(index)}
                onClick={() => choose(index)}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${index === active ? "bg-wash" : ""}`}
              >
                {name}
                <Check className={`size-[18px] shrink-0 text-accent-deep ${index === selected ? "" : "invisible"}`} aria-hidden="true" />
              </li>
            ))}
          </ul>
        </>
      )}
    </Field>
  );
}
