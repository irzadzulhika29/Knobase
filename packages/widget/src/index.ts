import { KnobaseChatElement } from "./element.ts";

if (!customElements.get("knobase-chat")) customElements.define("knobase-chat", KnobaseChatElement);

export { KnobaseChatElement };
