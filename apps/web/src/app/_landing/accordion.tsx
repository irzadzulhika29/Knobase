import { Plus } from "@/components/icons";

export type Item = { title: string; body: string };

/** Memakai <details> bawaan browser: satu grup hanya membuka satu isi, dan tetap jalan tanpa JavaScript. */
export const Accordion = ({ name, items, dark = false }: { name: string; items: Item[]; dark?: boolean }) => (
  <div className={dark ? "space-y-3" : "divide-y divide-line border-y border-line"}>
    {items.map((item, index) => (
      <details key={item.title} name={name} open={!dark && index === 0} className={`accordion group ${dark ? "rounded-2xl bg-forest-soft" : ""}`}>
        <summary
          className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl font-semibold ${dark ? "px-5 py-4.5 text-white hover:text-lime sm:px-6" : "py-4 text-[17px] hover:text-accent-deep"}`}
        >
          {item.title}
          <Plus className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
        </summary>
        <p className={`max-w-[60ch] ${dark ? "px-5 pb-5 text-white/80 sm:px-6" : "pb-5 text-muted"}`}>{item.body}</p>
      </details>
    ))}
  </div>
);
