import { useEffect, useId, useMemo } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { communityLogoFileError } from "@/lib/community-logo";
import { useTr } from "@/lib/i18n";

export function CommunityLogoPicker({ file, onChange, place, disabled = false }: {
  file: File | null;
  onChange: (file: File | null) => void;
  /** Makes the control clear when one form adds several named places. */
  place?: string;
  disabled?: boolean;
}) {
  const tr = useTr();
  const id = useId();
  const label = place
    ? tr(`Logo for ${place} (optional)`, `Logo de ${place} (opcional)`, `Logo de ${place} (facultatif)`)
    : tr("Logo (optional)", "Logo (opcional)", "Logo (facultatif)");
  const preview = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <div className="rounded-xl border border-[var(--ink)]/16 bg-[var(--card)] px-3 py-3">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--ink)]/12 bg-[var(--paper)] text-[var(--ink)]/55">
          {preview ? <img src={preview} alt="" width={44} height={44} className="size-full object-contain p-0.5" /> : <ImagePlus className="size-4" strokeWidth={1.5} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="block text-[12px] leading-snug text-[var(--ink)]/78">{label}</label>
          <button type="button" disabled={disabled} onClick={() => document.getElementById(id)?.click()} className="mt-1 min-h-8 text-left text-[13px] text-[var(--ink)] underline-offset-4 hover:underline disabled:opacity-50">
            {file ? tr("Change logo", "Cambiar logo", "Changer le logo") : tr("Add logo", "Añadir logo", "Ajouter un logo")}
          </button>
        </div>
        {file && (
          <button type="button" disabled={disabled} onClick={() => onChange(null)} aria-label={tr("Remove logo", "Quitar logo", "Retirer le logo")} className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--ink)]/70 active:bg-[var(--ink)]/10 disabled:opacity-50">
            <X className="size-4" strokeWidth={1.6} aria-hidden />
          </button>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const chosen = e.target.files?.[0] ?? null;
          if (chosen) {
            const problem = communityLogoFileError(chosen);
            if (problem === "type") toast.error(tr("Choose a JPG, PNG or WebP logo.", "Elige un logo JPG, PNG o WebP.", "Choisis un logo JPG, PNG ou WebP."));
            else if (problem === "size") toast.error(tr("Choose a logo smaller than 5 MB.", "Elige un logo de menos de 5 MB.", "Choisis un logo de moins de 5 Mo."));
            else onChange(chosen);
          }
          e.target.value = "";
        }}
      />
      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink)]/62">
        {tr("JPG, PNG or WebP, up to 5 MB. Use artwork you have permission to share.", "JPG, PNG o WebP, hasta 5 MB. Usa una imagen que tengas permiso para compartir.", "JPG, PNG ou WebP, 5 Mo maximum. Utilise une image que tu as le droit de partager.")}
      </p>
    </div>
  );
}
