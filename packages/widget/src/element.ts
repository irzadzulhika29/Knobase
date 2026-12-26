import type { ChatEvent } from "@knobase/core/chat/engine";
import type { MessageSource } from "@knobase/core/db/schema/index";
import { ApiError, type Client, createClient, type WidgetConfig } from "./client.ts";
import { readableOn } from "@knobase/core/color";
import { h, icon, renderMarkdown } from "./dom.ts";
import { styles } from "./styles.ts";

const ICONS = {
  chat: ["M12 2a9.7 9.7 0 1 1-4.6 18.2l-3.9 1.2a1 1 0 0 1-1.2-1.3l1.2-3.7A9.7 9.7 0 0 1 12 2zM8.5 8.7a1 1 0 0 0 0 2h7a1 1 0 0 0 0-2zM8.5 12.9a1 1 0 0 0 0 2h4a1 1 0 0 0 0-2z"],
  close: ["M6 6l12 12M18 6L6 18"],
  restart: ["M4 12a8 8 0 1 0 2.6-5.9L4 8.5", "M4 4v4.5h4.5"],
  send: ["M20 2.6c.9-.3 1.7.5 1.4 1.4l-5.7 16.7c-.4 1.1-1.9 1.2-2.4.1l-3.2-6.9-6.9-3.2c-1.1-.5-1-2 .1-2.4z"],
};
const FULL_SCREEN = "(width <= 480px)";
const MAX_SAVED_TURNS = 40;
const REMEMBER_MS = 7 * 86_400_000;

type Turn = { role: "user" | "assistant"; text: string; sources?: MessageSource[] };
type Saved = { conversationId?: string; turns: Turn[] };

/** Percakapan tersimpan di browser pengunjung sampai 7 hari sejak pesan terakhir, atau sampai ia memulai yang baru. */
const storage = {
  read(key: string): Saved {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as (Saved & { savedAt: number }) | null;
      if (Array.isArray(saved?.turns) && Date.now() - saved.savedAt < REMEMBER_MS) return saved;
      localStorage.removeItem(key);
    } catch {}
    return { turns: [] };
  },
  write(key: string, { conversationId, turns }: Saved) {
    try {
      if (turns.length === 0) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify({ conversationId, turns: turns.slice(-MAX_SAVED_TURNS), savedAt: Date.now() }));
    } catch {}
  },
};

export class KnobaseChatElement extends HTMLElement {
  static observedAttributes = ["project-id", "publishable-key", "api-url"];

  #life: AbortController | undefined;

  connectedCallback() {
    void this.#start();
  }
  disconnectedCallback() {
    this.#life?.abort();
  }
  attributeChangedCallback(_name: string, before: string | null, after: string | null) {
    if (this.isConnected && before !== after) void this.#start();
  }

  open() {
    this.shadowRoot?.querySelector<HTMLButtonElement>(".launcher[aria-expanded=false]")?.click();
  }
  close() {
    this.shadowRoot?.querySelector<HTMLButtonElement>(".launcher[aria-expanded=true]")?.click();
  }

  async #start() {
    this.#life?.abort();
    const life = (this.#life = new AbortController());
    // Menunggu satu giliran supaya beberapa atribut yang dipasang berurutan hanya memulai sekali.
    await Promise.resolve();
    const [projectId, publishableKey, apiUrl] = KnobaseChatElement.observedAttributes.map((name) => this.getAttribute(name));
    if (life.signal.aborted || !projectId || !publishableKey || !apiUrl) return;

    const client = createClient({ projectId, publishableKey, apiUrl });
    try {
      const config = await client.config(life.signal);
      if (!life.signal.aborted) this.#render(client, config, `knobase:${projectId}`, life.signal);
    } catch (error) {
      // Tombol chat tidak ditampilkan bila tidak akan berfungsi; penyebabnya ditulis untuk pemilik website.
      if (!life.signal.aborted) console.error(`[Knobase] Chat tidak bisa dimuat. ${(error as Error).message}`);
    }
  }

  #render(client: Client, config: WidgetConfig, storageKey: string, life: AbortSignal) {
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
    root.adoptedStyleSheets = [sheet];
    this.style.setProperty("--accent", config.accentColor);
    this.style.setProperty("--on-accent", readableOn(config.accentColor));

    const launcher = h("button", { class: "launcher", type: "button", "aria-expanded": "false" });
    const restart = h("button", { type: "button", "aria-label": "Mulai percakapan baru" }, icon(...ICONS.restart));
    const close = h("button", { type: "button", "aria-label": "Tutup chat" }, icon(...ICONS.close));
    const log = h("div", { class: "log", role: "log", "aria-live": "polite", tabindex: "0", "aria-label": "Isi percakapan" });
    const input = h("textarea", {
      rows: "1",
      maxlength: "2000",
      "aria-label": "Tulis pesan",
      placeholder: "Tulis pesan",
      enterkeyhint: "send",
    });
    const send = h("button", { class: "send", type: "submit", "aria-label": "Kirim" }, icon(...ICONS.send));
    const form = h("form", {}, input, send);
    const avatar = h("img", { src: config.avatarUrl, alt: "", width: "36", height: "36" });
    // Website pelanggan bisa memblokir gambar dari luar. Nama bot tetap cukup sebagai kepala chat.
    avatar.addEventListener("error", () => avatar.remove());
    const header = h("header", {}, avatar, h("h2", {}, config.botName), restart, close);
    const dialog = h("dialog", { "aria-label": `Chat dengan ${config.botName}` }, header, log, form);
    root.replaceChildren(dialog, launcher);

    const saved = storage.read(storageKey);
    let { turns, conversationId } = saved;
    let running: AbortController | undefined;
    /** Jawaban yang sedang mengalir. Belum masuk `turns` sampai selesai. */
    let partial: Turn | undefined;

    const save = () => storage.write(storageKey, { conversationId, turns: partial?.text ? [...turns, partial] : turns });
    const sync = () => {
      send.disabled = Boolean(running) || !input.value.trim();
      restart.disabled = turns.length === 0;
      log.setAttribute("aria-busy", String(Boolean(running)));
    };
    const nearBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    const toBottom = () => log.scrollTo({ top: log.scrollHeight });

    function fill(bubble: HTMLElement, turn: Turn) {
      if (turn.role === "user") return bubble.replaceChildren(turn.text);
      bubble.replaceChildren(...(turn.text ? renderMarkdown(turn.text) : [h("p", { class: "waiting" }, "Sedang mencari jawaban")]));
      if (!turn.sources?.length) return;
      const items = turn.sources.map((s) => h("li", {}, `${s.n}. ${s.documentName}${s.page ? `, hal. ${s.page}` : ""}`));
      bubble.append(h("details", {}, h("summary", {}, "Sumber"), h("ol", {}, ...items)));
    }
    function addBubble(turn: Turn): HTMLElement {
      const bubble = h("div", { class: `bubble ${turn.role === "user" ? "user" : "bot"}` });
      fill(bubble, turn);
      log.append(bubble);
      return bubble;
    }
    function draw() {
      log.replaceChildren(h("div", { class: "bubble bot" }, h("p", {}, config.greeting)));
      if (turns.length === 0 && config.suggestions.length > 0) {
        const buttons = config.suggestions.map((text) => {
          const button = h("button", { type: "button" }, text);
          button.addEventListener("click", () => {
            input.focus();
            void ask(text);
          });
          return button;
        });
        log.append(h("div", { class: "suggestions" }, ...buttons));
      }
      for (const turn of turns) addBubble(turn);
      sync();
    }

    async function ask(text: string) {
      const question = text.trim();
      if (!question || running) return;
      const mine = (running = new AbortController());
      const signal = AbortSignal.any([mine.signal, life]);
      log.querySelector(".suggestions")?.remove();
      log.querySelector(".error")?.remove();
      const user: Turn = { role: "user", text: question };
      const reply: Turn = { role: "assistant", text: "" };
      turns = [...turns, user];
      partial = reply;
      save();
      addBubble(user);
      const bubble = addBubble(reply);
      toBottom();
      sync();

      let frame = 0;
      const paint = () => {
        frame = 0;
        const follow = nearBottom();
        fill(bubble, reply);
        if (follow) toBottom();
      };
      let failure: string | undefined;
      const handle = (event: ChatEvent) => {
        if (event.type === "delta") reply.text += event.text;
        else if (event.type === "sources") reply.sources = event.sources;
        else if (event.type === "done") conversationId = event.conversationId;
        else throw new ApiError(event.code, event.message);
        frame ||= requestAnimationFrame(paint);
      };

      try {
        try {
          for await (const event of client.ask(question, conversationId, signal)) handle(event);
        } catch (error) {
          // Percakapan yang tersimpan di browser bisa sudah dihapus pemiliknya. Lanjutkan sebagai percakapan baru.
          if (!(error instanceof ApiError && error.code === "not_found" && conversationId && !reply.text)) throw error;
          conversationId = undefined;
          for await (const event of client.ask(question, undefined, signal)) handle(event);
        }
        if (!reply.text) failure = "Jawaban terputus. Coba kirim lagi.";
      } catch (error) {
        if (signal.aborted) return;
        failure = error instanceof ApiError ? error.message : "Koneksi terputus. Periksa internetmu, lalu kirim lagi.";
      } finally {
        cancelAnimationFrame(frame);
        if (running === mine) running = partial = undefined;
      }
      paint();
      if (reply.text) turns = [...turns, reply];
      else bubble.remove();
      if (failure) {
        log.append(h("div", { class: "error", role: "alert" }, failure));
        toBottom();
      }
      save();
      sync();
    }

    function show() {
      launcher.setAttribute("aria-expanded", "true");
      launcher.setAttribute("aria-label", "Tutup chat");
      launcher.replaceChildren(icon(...ICONS.close));
      const full = matchMedia(FULL_SCREEN).matches;
      // Layar penuh memakai dialog modal: fokus dan pembaca layar tertahan di dalamnya.
      if (full) dialog.showModal();
      else dialog.show();
      toBottom();
      // Di ponsel, memfokuskan kolom teks langsung memunculkan keyboard yang menutupi sapaan.
      (full ? close : input).focus();
    }
    function hide() {
      dialog.close();
    }
    function labelClosed() {
      launcher.setAttribute("aria-expanded", "false");
      launcher.setAttribute("aria-label", `Buka chat dengan ${config.botName}`);
      launcher.replaceChildren(icon(...ICONS.chat));
    }

    launcher.addEventListener("click", () => (dialog.open ? hide() : show()));
    close.addEventListener("click", hide);
    dialog.addEventListener("close", () => {
      labelClosed();
      launcher.focus();
    });
    dialog.addEventListener("keydown", (event) => {
      // Dialog biasa tidak menangani Escape sendiri. Tombol juga ditahan agar pintasan website tidak ikut jalan.
      event.stopPropagation();
      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        hide();
      }
    });
    restart.addEventListener("click", () => {
      running?.abort();
      running = partial = undefined;
      turns = [];
      conversationId = undefined;
      save();
      draw();
      input.focus();
    });
    input.addEventListener("input", sync);
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (running || !input.value.trim()) return;
      const text = input.value;
      input.value = "";
      void ask(text);
    });

    // Hanya bila ada jawaban yang belum selesai. Tab lama yang ditutup tidak boleh menimpa percakapan dari tab lain.
    window.addEventListener("pagehide", () => partial && save(), { signal: life });
    window.addEventListener(
      "storage",
      (event) => {
        if (event.key !== storageKey || running) return;
        ({ turns, conversationId } = storage.read(storageKey));
        draw();
        toBottom();
      },
      { signal: life },
    );

    labelClosed();
    draw();
  }
}
