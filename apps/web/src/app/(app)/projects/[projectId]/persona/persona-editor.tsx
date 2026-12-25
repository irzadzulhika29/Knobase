"use client";
import type { PersonaInput } from "@knobase/core/personas";
import { Plus, Save, X } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useId, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { ChatPanel } from "@/components/chat-panel";
import { controlClass, SelectField, TextArea, TextField } from "@/components/field";
import { Notice } from "@/components/notice";
import { Sheet, SheetBody, Toolbar } from "@/components/sheet";
import { savePersonaAction } from "@/lib/actions";

const MAX_SUGGESTIONS = 4;

export function PersonaEditor({ projectId, saved, note }: { projectId: string; saved: PersonaInput; note: ReactNode }) {
  const formId = useId();
  const [form, setForm] = useState(saved);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const cleaned = { ...form, suggestions: form.suggestions.map((s) => s.trim()).filter(Boolean) };
  const dirty = JSON.stringify(cleaned) !== JSON.stringify(saved);
  const set = <K extends keyof PersonaInput>(key: K, value: PersonaInput[K]) => setForm((old) => ({ ...old, [key]: value }));

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    start(async () => {
      const result = await savePersonaAction(projectId, cleaned);
      if (!result.ok) return setError(result.message);
      setForm(cleaned);
    });
  }

  return (
    <>
      <Toolbar pinned>
        <Button type="submit" form={formId} size="lg" icon={Save} pending={pending} disabled={!dirty}>
          Simpan
        </Button>
        <p role="status" className="text-sm text-muted">
          {dirty ? "Ada perubahan yang belum disimpan" : "Semua perubahan tersimpan"}
        </p>
      </Toolbar>
      <div className="flex grow gap-3.5 xl:min-h-0">
        <form id={formId} onSubmit={submit} className="flex min-w-0 grow flex-col xl:overflow-y-auto">
          <Sheet title="Persona" description="Atur siapa bot ini dan bagaimana ia menjawab. Faktanya selalu diambil dari file.">
            <SheetBody className="max-w-2xl space-y-6">
              {error && <Notice kind="error">{error}</Notice>}
              <TextField
                label="Nama bot"
                value={form.botName}
                onChange={(e) => set("botName", e.target.value)}
                required
                maxLength={60}
                autoComplete="off"
              />
              <TextArea
                label="Peran dan instruksi"
                value={form.instructions}
                onChange={(e) => set("instructions", e.target.value)}
                maxLength={4000}
                className="min-h-36!"
                placeholder="Contoh: Kamu staf layanan pelanggan Kopi Sinar Pagi. Sapa pelanggan dengan Kak. Bila ditanya rekomendasi, tanyakan dulu alat seduhnya."
                hint="Tulis seperti memberi arahan ke karyawan baru."
              />
              <div className="grid gap-6 sm:grid-cols-3">
                <SelectField label="Gaya bahasa" value={form.tone} onChange={(e) => set("tone", e.target.value as PersonaInput["tone"])}>
                  <option value="ramah">Ramah</option>
                  <option value="formal">Formal</option>
                  <option value="santai">Santai</option>
                </SelectField>
                <SelectField
                  label="Panjang jawaban"
                  value={form.answerLength}
                  onChange={(e) => set("answerLength", e.target.value as PersonaInput["answerLength"])}
                >
                  <option value="ringkas">Ringkas</option>
                  <option value="sedang">Sedang</option>
                  <option value="lengkap">Lengkap</option>
                </SelectField>
                <SelectField label="Bahasa" value={form.language} onChange={(e) => set("language", e.target.value as PersonaInput["language"])}>
                  <option value="ikuti">Ikuti penanya</option>
                  <option value="id">Indonesia</option>
                  <option value="en">Inggris</option>
                </SelectField>
              </div>
              <TextArea
                label="Sapaan awal"
                value={form.greeting}
                onChange={(e) => set("greeting", e.target.value)}
                required
                maxLength={300}
                rows={2}
                className="min-h-0!"
              />
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Contoh pertanyaan</legend>
                <div className="space-y-2">
                  {form.suggestions.map((text, index) => (
                    <div key={index} className="flex gap-1">
                      <input
                        value={text}
                        aria-label={`Contoh pertanyaan ${index + 1}`}
                        maxLength={80}
                        autoFocus={text === ""}
                        onChange={(e) => set("suggestions", form.suggestions.with(index, e.target.value))}
                        className={`${controlClass} h-11`}
                      />
                      <IconButton
                        icon={X}
                        label={`Hapus contoh ${index + 1}`}
                        onClick={() => set("suggestions", form.suggestions.toSpliced(index, 1))}
                        className="size-11!"
                      />
                    </div>
                  ))}
                </div>
                {form.suggestions.length < MAX_SUGGESTIONS && (
                  <Button variant="ghost" size="sm" icon={Plus} className="mt-2 -ml-3" onClick={() => set("suggestions", [...form.suggestions, ""])}>
                    Tambah contoh
                  </Button>
                )}
                <p className="mt-1 text-[13px] text-muted">Tampil sebagai tombol di awal chat, paling banyak {MAX_SUGGESTIONS}.</p>
              </fieldset>
              <TextArea
                label="Kalimat saat tidak tahu"
                value={form.fallbackMessage}
                onChange={(e) => set("fallbackMessage", e.target.value)}
                required
                maxLength={500}
                rows={2}
                className="min-h-0!"
                hint="Dikirim apa adanya bila jawabannya tidak ada di file."
              />
              <TextField
                label="Kontak lanjutan"
                value={form.contact}
                onChange={(e) => set("contact", e.target.value)}
                maxLength={200}
                autoComplete="off"
                placeholder="WhatsApp 0812-0000-1234"
                hint="Opsional. Ditambahkan di bawah kalimat saat tidak tahu."
              />
              <label className="flex cursor-pointer gap-3">
                <input
                  type="checkbox"
                  checked={form.showSources}
                  onChange={(e) => set("showSources", e.target.checked)}
                  className="mt-0.5 size-[18px] shrink-0 accent-accent-deep"
                />
                <span>
                  <span className="font-medium">Tampilkan sumber jawaban</span>
                  <span className="block text-[13px] text-muted">Pelanggan bisa melihat nama file yang menjadi dasar jawaban.</span>
                </span>
              </label>
            </SheetBody>
          </Sheet>
        </form>
        <aside className="hidden w-[380px] shrink-0 pt-3.5 xl:flex">
          <ChatPanel
            projectId={projectId}
            botName={saved.botName}
            greeting={saved.greeting}
            suggestions={saved.suggestions}
            note={dirty ? <p className="px-5 pt-4 text-[13px] text-warn">Simpan dulu supaya perubahan berlaku di sini.</p> : note}
            className="w-full rounded-tl-lg"
          />
        </aside>
      </div>
    </>
  );
}
