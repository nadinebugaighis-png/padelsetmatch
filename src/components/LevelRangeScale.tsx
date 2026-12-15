import * as SliderPrimitive from "@radix-ui/react-slider";
import { RATING_MAX, RATING_MIN, RATING_STEP, clampRating, fmtRating, rangeNumbers, rangeWords } from "@/lib/level-label";
import { LevelGuideLink } from "@/components/LevelGuide";

type Tr = (en: string, es: string, fr?: string) => string;

/**
 * Two-thumb level scale for a match (Playtomic 0 to 7): the host slides to the
 * lowest and highest level welcome, e.g. 2.7 to 3.6. Both ends at the edges
 * reads "All levels".
 */
export function LevelRangeScale({ value, onChange, tr, label }: {
  value: [number, number];
  onChange: (v: [number, number]) => void;
  tr: Tr;
  label: string;
}) {
  const [lo, hi] = value;
  const everyone = lo <= RATING_MIN && hi >= RATING_MAX;
  const pick = (v: number[]) => onChange([clampRating(v[0] ?? lo), clampRating(v[1] ?? hi)]);
  const thumb = "block h-6 w-6 rounded-full border border-[var(--ink)]/30 bg-[var(--card)] shadow focus-visible:outline-none focus-visible:ring-2";
  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-[var(--ink)]">{label}</span>
        <span className="font-serif text-[18px] tabular-nums text-[var(--ink)]" data-testid="level-range-value">
          {everyone ? tr("All levels", "Todos los niveles", "Tous niveaux") : rangeNumbers(lo, hi)}
        </span>
      </div>
      <p className="mt-0.5 text-[11px] text-[var(--ink)]/76">
        {everyone
          ? tr("Slide either end to set a range, such as 2.7 to 3.6.", "Desliza los extremos para fijar un rango, por ejemplo de 2.7 a 3.6.", "Glisse les extrémités pour fixer une plage, par exemple 2.7 à 3.6.")
          : rangeWords(lo, hi, tr)}
      </p>
      <SliderPrimitive.Root
        className="relative mt-2 flex h-8 w-full touch-none select-none items-center"
        min={RATING_MIN}
        max={RATING_MAX}
        step={RATING_STEP}
        minStepsBetweenThumbs={1}
        value={[lo, hi]}
        onValueChange={pick}
        aria-label={label}
      >
        <SliderPrimitive.Track className="relative h-px w-full grow bg-[var(--ink)]/20">
          <SliderPrimitive.Range className="absolute h-[3px] -top-px rounded-full bg-[var(--ink)]" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb aria-label={tr("Lowest level", "Nivel mínimo", "Niveau minimum")} aria-valuetext={fmtRating(lo)} className={thumb} />
        <SliderPrimitive.Thumb aria-label={tr("Highest level", "Nivel máximo", "Niveau maximum")} aria-valuetext={fmtRating(hi)} className={thumb} />
      </SliderPrimitive.Root>
      <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[var(--ink)]/60">
        <span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span>
      </div>
      <div className="mt-1 flex justify-end">
        <LevelGuideLink rating={everyone ? null : lo} tone="light" />
      </div>
    </div>
  );
}
