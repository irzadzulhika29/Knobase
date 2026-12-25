import "./index.ts";

/** <script src="https://HOST/widget.js" data-project="..." data-key="pk_..." async></script> */
const script = document.currentScript as HTMLScriptElement | null;

function mount({ project, key, position, api }: DOMStringMap, src: string) {
  if (!project || !key) return console.error("[Knobase] Atribut data-project dan data-key wajib diisi.");
  const element = document.createElement("knobase-chat");
  element.setAttribute("project-id", project);
  element.setAttribute("publishable-key", key);
  element.setAttribute("api-url", api ?? new URL(src).origin);
  if (position) element.setAttribute("position", position);
  document.body.append(element);
}

if (script) {
  const run = () => mount(script.dataset, script.src);
  if (document.body) run();
  else document.addEventListener("DOMContentLoaded", run, { once: true });
}
