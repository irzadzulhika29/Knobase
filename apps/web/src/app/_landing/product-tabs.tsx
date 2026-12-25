"use client";
import { Check } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

export type ProductTab = {
  name: string;
  title: string;
  body: string;
  points: string[];
  panel: string;
  visual: { image: StaticImageData; alt: string } | ReactNode;
};

const isImage = (visual: ProductTab["visual"]): visual is { image: StaticImageData; alt: string } =>
  typeof visual === "object" && visual !== null && "image" in visual;

export function ProductTabs({ label, tabs }: { label: string; tabs: ProductTab[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + tabs.length) % tabs.length;
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="on-dark mx-auto grid w-full max-w-[560px] grid-cols-2 gap-1 rounded-[20px] bg-forest p-1.5 sm:grid-cols-4 sm:rounded-full"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.name}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={active === index}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            className={`h-11 rounded-full px-4 font-semibold transition-colors ${active === index ? "bg-white text-ink" : "text-white/85 hover:text-white"}`}
          >
            {tab.name}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.name}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={active !== index}
          className={`mt-6 overflow-clip rounded-[28px] ${tab.panel}`}
        >
          <div className="grid lg:h-[540px] lg:grid-cols-[0.8fr_1fr]">
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
              <h3 className="font-display text-[28px] leading-[1.12] font-bold tracking-[-0.02em] sm:text-[34px]">{tab.title}</h3>
              <p className="mt-4 text-[17px] text-soft">{tab.body}</p>
              <ul className="mt-6 space-y-3">
                {tab.points.map((point) => (
                  <li key={point} className="flex gap-3 font-medium">
                    <Check className="mt-0.5 size-5 shrink-0 text-accent-deep" strokeWidth={2.4} aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            {isImage(tab.visual) ? (
              <div className="relative h-[260px] sm:h-[400px] lg:mt-14 lg:h-auto">
                <Image
                  src={tab.visual.image}
                  alt={tab.visual.alt}
                  sizes="(min-width: 1024px) 860px, 130vw"
                  loading="eager"
                  fetchPriority="low"
                  className="absolute top-0 left-7 h-full w-auto max-w-none min-w-full rounded-tl-card object-cover object-left-top shadow-float sm:left-10 lg:left-0"
                />
              </div>
            ) : (
              <div className="flex items-center justify-center px-5 pb-7 sm:px-10 sm:pb-10 lg:p-10 lg:pl-0">{tab.visual}</div>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
