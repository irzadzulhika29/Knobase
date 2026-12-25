import { type Block, type Inline, parseMarkdown } from "@knobase/core/chat/markdown";
import { Fragment, type ReactNode } from "react";

const inline = (parts: Inline[]): ReactNode =>
  parts.map((part, i) => {
    switch (part.type) {
      case "text":
        return <Fragment key={i}>{part.text}</Fragment>;
      case "break":
        return <br key={i} />;
      case "code":
        return (
          <code key={i} className="font-mono text-[0.92em]">
            {part.text}
          </code>
        );
      case "strong":
        return <strong key={i}>{inline(part.children)}</strong>;
      case "em":
        return <em key={i}>{inline(part.children)}</em>;
      case "link":
        return (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="text-accent-deep underline underline-offset-2">
            {inline(part.children)}
          </a>
        );
      case "cite":
        return (
          <sup key={i} className="ml-0.5 text-[11px] font-medium text-accent-deep tabular-nums">
            {part.n}
          </sup>
        );
    }
  });

function block(item: Block, key: number): ReactNode {
  if (item.type === "list") {
    const List = item.ordered ? "ol" : "ul";
    return (
      <List key={key} start={item.ordered ? item.start : undefined} className={`space-y-1 pl-5 ${item.ordered ? "list-decimal" : "list-disc"}`}>
        {item.items.map((parts, i) => (
          <li key={i}>{inline(parts)}</li>
        ))}
      </List>
    );
  }
  return (
    <p key={key} className={item.type === "heading" ? "font-semibold" : undefined}>
      {inline(item.children)}
    </p>
  );
}

export const Markdown = ({ children }: { children: string }) => (
  <div className="space-y-2 wrap-anywhere">{parseMarkdown(children).map(block)}</div>
);
