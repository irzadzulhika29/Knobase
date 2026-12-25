import { Plus } from "@/components/icons";

export type Item = { title: string; body: string };

/** Memakai <details> bawaan browser: satu grup hanya membuka satu isi, dan tetap jalan tanpa JavaScript. */
export const Accordion = ({ name, items, boxed = false }: { name: string; items: Item[]; boxed?: boolean }) => (
  <div className={boxed ? "space-y-3" : "divide-y divide-rule border-y border-rule"}>
    {items.map((item, index) => (
      <details key={item.title} name={name} open={!boxed && index === 0} className={`accordion group ${boxed ? "rounded-2xl bg-surface" : ""}`}>
        <summary
          className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl font-semibold hover:text-accent-deep ${boxed ? "px-5 py-4.5 sm:px-6" : "py-4 text-[17px]"}`}
        >
          {item.title}
          <Plus className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
        </summary>
        <p className={`max-w-[60ch] pb-5 text-soft ${boxed ? "px-5 sm:px-6" : ""}`}>{item.body}</p>
      </details>
    ))}
  </div>
);
