import type { AnswerOptions } from "@knobase/core/personas";
import { SelectField } from "./field";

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
        <SelectField label="Panjang jawaban" value={value.answerLength} onChange={(e) => onChange({ answerLength: e.target.value as AnswerOptions["answerLength"] })}>
          <option value="ringkas">Ringkas</option>
          <option value="sedang">Sedang</option>
          <option value="lengkap">Lengkap</option>
        </SelectField>
        <SelectField label="Gaya bahasa" value={value.tone} onChange={(e) => onChange({ tone: e.target.value as AnswerOptions["tone"] })}>
          <option value="ramah">Ramah</option>
          <option value="formal">Formal</option>
          <option value="santai">Santai</option>
        </SelectField>
        <SelectField label="Bahasa" value={value.language} onChange={(e) => onChange({ language: e.target.value as AnswerOptions["language"] })}>
          <option value="ikuti">Ikuti penanya</option>
          <option value="id">Indonesia</option>
          <option value="en">Inggris</option>
        </SelectField>
      </div>
    </>
  );
}
