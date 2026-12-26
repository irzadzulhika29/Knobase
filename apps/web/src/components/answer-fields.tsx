import type { AnswerOptions } from "@knobase/core/personas";
import { SelectField } from "./select";

const LENGTHS = [
  ["ringkas", "Ringkas"],
  ["sedang", "Sedang"],
  ["lengkap", "Lengkap"],
] as const;
const TONES = [
  ["ramah", "Ramah"],
  ["formal", "Formal"],
  ["santai", "Santai"],
] as const;
const LANGUAGES = [
  ["ikuti", "Ikuti penanya"],
  ["id", "Indonesia"],
  ["en", "Inggris"],
] as const;

type Props = { value: AnswerOptions; onChange: (change: Partial<AnswerOptions>) => void; className?: string };

/** Pengaturan hasil jawaban, dipakai di Persona dan playground. */
export function AnswerFields({ value, onChange, className = "" }: Props) {
  return (
    <>
      <label className="flex cursor-pointer items-start justify-between gap-4">
        <span>
          <span className="block font-medium">Tampilkan sumber jawaban</span>
          <span className="block text-[13px] text-muted">Nama file dan nomor kutipan di bawah jawaban.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={value.showSources}
          onChange={(event) => onChange({ showSources: event.target.checked })}
          className="switch"
        />
      </label>
      <div className={`mt-5 grid gap-4 ${className}`}>
        <SelectField label="Panjang jawaban" value={value.answerLength} options={LENGTHS} onChange={(answerLength) => onChange({ answerLength })} />
        <SelectField label="Gaya bahasa" value={value.tone} options={TONES} onChange={(tone) => onChange({ tone })} />
        <SelectField label="Bahasa" value={value.language} options={LANGUAGES} onChange={(language) => onChange({ language })} />
      </div>
    </>
  );
}
