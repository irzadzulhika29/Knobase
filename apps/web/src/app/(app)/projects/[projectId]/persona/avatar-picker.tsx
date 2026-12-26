import type { AvatarId } from "@knobase/core/avatars";

export type AvatarOption = { id: AvatarId; name: string; url: string };

export const AvatarPicker = ({ avatars, value, onChange }: { avatars: AvatarOption[]; value: AvatarId; onChange: (id: AvatarId) => void }) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-medium">Avatar</legend>
    <div className="flex gap-3">
      {avatars.map(({ id, name, url }) => (
        <label
          key={id}
          className="cursor-pointer rounded-2xl ring-1 ring-rule outline-offset-3 transition-shadow hover:ring-field has-checked:ring-3 has-checked:ring-accent-deep has-focus-visible:outline-2 has-focus-visible:outline-accent-deep"
        >
          <input type="radio" name="avatar" value={id} checked={id === value} onChange={() => onChange(id)} className="sr-only" />
          <img src={url} alt={name} width={256} height={256} className="size-20 rounded-2xl" />
        </label>
      ))}
    </div>
  </fieldset>
);
