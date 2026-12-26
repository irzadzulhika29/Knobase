export const styles = /* css */ `
:host {
  all: initial;
  color-scheme: light;
  --side: 20px;
}
*, *::before, *::after { box-sizing: border-box; }
button, textarea { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
button:disabled { cursor: default; opacity: .45; }
svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; display: block; }
:focus-visible { outline: 2px solid #12151c; outline-offset: 2px; }

.launcher, dialog {
  position: fixed;
  z-index: 2147483000;
  right: calc(var(--side) + env(safe-area-inset-right, 0px));
  left: auto;
  font: 400 15px/1.5 "DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #12151c;
}
:host([position="left"]) :is(.launcher, dialog) { left: calc(var(--side) + env(safe-area-inset-left, 0px)); right: auto; }

.launcher {
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: 0 8px 24px -6px rgb(18 21 28 / .4), 0 0 0 1px rgb(18 21 28 / .05);
  transition: scale .15s ease-out;
}
.launcher:active { scale: .95; }
.launcher svg { width: 27px; height: 27px; }
.launcher[aria-expanded="false"] svg, .send svg { fill: currentColor; fill-rule: evenodd; stroke: none; }

dialog {
  bottom: calc(92px + env(safe-area-inset-bottom, 0px));
  top: auto;
  margin: 0;
  padding: 0;
  border: 0;
  width: min(384px, calc(100vw - 40px));
  max-width: none;
  height: min(620px, calc(100dvh - 124px));
  max-height: none;
  border-radius: 20px;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 24px 64px -16px rgb(18 21 28 / .38), 0 0 0 1px rgb(18 21 28 / .07);
}
dialog[open] { display: flex; flex-direction: column; transition: opacity .16s ease-out, translate .16s ease-out; }
@starting-style { dialog[open] { opacity: 0; translate: 0 10px; } }
dialog::backdrop { background: none; }

header { display: flex; align-items: center; gap: 8px; min-height: 60px; padding: 8px 10px 8px 16px; background: var(--accent); color: var(--on-accent); }
header img { flex: none; margin-right: 4px; border-radius: 50%; }
header h2 { flex: 1; min-width: 0; margin: 0; font-size: 16px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
header button { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; }
header button:focus-visible { outline-color: currentColor; outline-offset: -3px; }

.log { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 18px 16px; display: flex; flex-direction: column; gap: 12px; }
.log::-webkit-scrollbar { width: 11px; }
.log::-webkit-scrollbar-thumb { border: 3px solid transparent; border-radius: 99px; background: rgb(0 0 0 / .22) padding-box; }
.log::-webkit-scrollbar-thumb:hover { background-color: rgb(0 0 0 / .4); }
.log:focus-visible { outline-offset: -3px; }
.bubble { width: fit-content; max-width: 88%; padding: 10px 14px; border-radius: 16px; overflow-wrap: anywhere; }
.bot { background: #f1f3f6; border-bottom-left-radius: 5px; }
.user { margin-left: auto; background: var(--accent); color: var(--on-accent); border-bottom-right-radius: 5px; white-space: pre-wrap; }
.bubble :is(p, ul, ol) { margin: 0; }
.bubble > * + * { margin-top: 8px; }
.bubble :is(ul, ol) { padding-left: 20px; }
.bubble li + li { margin-top: 4px; }
.bubble a { color: inherit; text-underline-offset: 2px; }
.bubble code { font-family: ui-monospace, Consolas, monospace; font-size: .92em; }
.heading { font-weight: 600; }
sup { margin-left: 2px; font-size: 11px; line-height: 0; font-weight: 600; color: #434b5a; }
.waiting { color: #5a6373; }
details { font-size: 13px; color: #434b5a; }
summary { cursor: pointer; width: fit-content; border-radius: 4px; }
details ol { margin-top: 4px; list-style: none; padding: 0; }
.error { padding: 10px 14px; border-radius: 12px; background: #fdeeec; color: #a11d12; font-size: 14px; overflow-wrap: anywhere; }
.suggestions { display: flex; flex-wrap: wrap; gap: 8px; }
.suggestions button { min-height: 40px; padding: 8px 13px; border-radius: 12px; text-align: left; font-size: 14px; box-shadow: inset 0 0 0 1px #8a93a3; }

form { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid #eceef2; }
textarea { flex: 1; min-width: 0; min-height: 44px; max-height: 120px; field-sizing: content; resize: none; padding: 10px 13px; border: 1px solid #8a93a3; border-radius: 12px; background: #fff; font-size: 16px; line-height: 1.4; }
textarea::placeholder { color: #626b7c; opacity: 1; }
textarea:focus-visible { outline-offset: -1px; }
.send { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 12px; background: var(--accent); color: var(--on-accent); }

@media (hover: hover) {
  .suggestions button:hover { background: #f1f3f6; }
  header button:hover { background: rgb(18 21 28 / .12); }
}
@media (width <= 480px) {
  dialog { inset: 0 !important; width: 100vw; height: 100dvh; border-radius: 0; box-shadow: none; }
  header { padding-top: calc(8px + env(safe-area-inset-top, 0px)); }
}
@media (prefers-reduced-motion: reduce) {
  dialog[open], .launcher { transition: none; }
}
@media print { .launcher, dialog { display: none; } }
`;
