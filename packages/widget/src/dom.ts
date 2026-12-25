import { type Block, type Inline, parseMarkdown } from "@knobase/core/chat/markdown";

type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | boolean | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false) continue;
    element.setAttribute(name, value === true ? "" : value);
  }
  element.append(...children.filter((c): c is Node | string => Boolean(c)));
  return element;
}

const SVG = "http://www.w3.org/2000/svg";

export function icon(...paths: string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

const inline = (parts: Inline[]): (Node | string)[] =>
  parts.map((part) => {
    switch (part.type) {
      case "text":
        return part.text;
      case "break":
        return h("br");
      case "code":
        return h("code", {}, part.text);
      case "strong":
      case "em":
        return h(part.type, {}, ...inline(part.children));
      case "link":
        return h("a", { href: part.href, target: "_blank", rel: "noopener noreferrer" }, ...inline(part.children));
      case "cite":
        return h("sup", {}, String(part.n));
    }
  });

function block(item: Block): HTMLElement {
  if (item.type === "list") {
    const items = item.items.map((parts) => h("li", {}, ...inline(parts)));
    return item.ordered ? h("ol", { start: String(item.start) }, ...items) : h("ul", {}, ...items);
  }
  return h("p", { class: item.type === "heading" ? "heading" : undefined }, ...inline(item.children));
}

/** Teks dari model hanya pernah masuk sebagai simpul teks, tidak pernah lewat innerHTML. */
export const renderMarkdown = (source: string): HTMLElement[] => parseMarkdown(source).map(block);
