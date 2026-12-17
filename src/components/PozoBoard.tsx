import { photoSrc } from "@/lib/photo-src";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { useTr } from "@/lib/i18n";
import { pozoPlan, roundStarts, seatsByCourt, type StructuredFormat } from "@/lib/pozo-plan";

type Seat = { id: string; name: string; photo: string | null; me: boolean };

/**
 * The generated structure of a pozo or americana: courts filling four by four,
 * how many rounds fit and when each starts. Names appear only when the viewer
 * may see them; otherwise places show as taken.
 */
export function PozoBoard({ format, capacity, signedUp, minutes, startsAt, players, locale, preview }: {
  format: StructuredFormat;
  capacity: number;
  signedUp: number;
  minutes: number;
  /** ISO start, or null while the organiser has not picked one. */
  startsAt: string | null;
  players: Seat[];
  locale: string;
  preview?: boolean;
}) {
  const tr = useTr();
  const plan = pozoPlan({ capacity, signedUp, minutes });
  const taken = Math.min(plan.places, signedUp);
  // Unnamed places (viewer not signed up yet) still show as taken.
  const seats = seatsByCourt<Seat | "taken">(
    Array.from({ length: taken }, (_, i) => players[i] ?? "taken"),
    plan.courts,
  );
  const times = startsAt ? roundStarts(startsAt, plan.rounds) : [];
  const clock = (d: Date) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const filling = Math.min(plan.courts, plan.readyCourts + 1);

  const status = plan.full
    ? tr("Every court is full.", "Todas las pistas están completas.", "Tous les terrains sont complets.")
    : taken === 0
      ? tr("Four players fill a court. Take the first place.", "Cuatro jugadores llenan una pista. Ocupa la primera plaza.", "Quatre joueurs remplissent un terrain. Prends la première place.")
      : plan.toNextCourt === 1
        ? tr(`One more player completes court ${filling}.`, `Un jugador más completa la pista ${filling}.`, `Encore un joueur pour compléter le terrain ${filling}.`)
        : tr(`${plan.toNextCourt} more players complete court ${filling}.`, `${plan.toNextCourt} jugadores más completan la pista ${filling}.`, `Encore ${plan.toNextCourt} joueurs pour compléter le terrain ${filling}.`);

  const rule = format === "pozo"
    ? tr("Win and you move up a court, lose and you move down. Court 1 is the one to reach.", "Si ganas subes una pista, si pierdes bajas. La pista 1 es la meta.", "Tu gagnes, tu montes d'un terrain. Tu perds, tu descends. Le terrain 1 est le but.")
    : tr("A new partner every round. Each game you win counts for you, and the highest total wins.", "Pareja nueva en cada ronda. Cada juego ganado suma para ti y gana quien más sume.", "Un nouveau partenaire à chaque tour. Chaque jeu gagné compte pour toi, le plus haut total l'emporte.");

  const figure = "text-serif text-[26px] leading-none text-[var(--ink)]";
  const caption = "mt-1.5 text-[9.5px] uppercase tracking-[0.2em] text-[var(--ink)]/78";

  return (
    <section aria-label={tr("How it is organised", "Cómo se organiza", "Organisation")} className="mt-6 rounded-[22px] border border-[var(--ink)]/13 bg-white p-5 shadow-[0_10px_30px_-22px_rgba(15,62,46,0.55)]">
      <div className="grid grid-cols-3 text-center">
        <div><div className={figure}>{plan.courts}</div><div className={caption}>{tr("Courts", "Pistas", "Terrains")}</div></div>
        <div><div className={figure}>{plan.places}</div><div className={caption}>{tr("Players", "Jugadores", "Joueurs")}</div></div>
        <div><div className={figure}>{plan.rounds}</div><div className={caption}>{tr("Rounds", "Rondas", "Tours")}</div></div>
      </div>

      {!preview && (
        <>
          <p className="mt-5 text-center text-[14px] leading-relaxed text-[var(--ink)]/86" data-testid="pozo-status">{status}</p>
          <ol className="mt-4 space-y-2.5">
            {seats.map((court, index) => {
              const ready = court.every((seat) => seat !== null);
              return (
                <li key={index} className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 ${ready ? "bg-[var(--ink)]/[0.06]" : "bg-[var(--ink)]/[0.025]"}`}>
                  <div className="min-w-0">
                    <div className="text-serif text-[17px] leading-tight text-[var(--ink)]">{tr(`Court ${index + 1}`, `Pista ${index + 1}`, `Terrain ${index + 1}`)}</div>
                    <div className="text-[9.5px] uppercase tracking-[0.2em] text-[var(--ink)]/74">
                      {ready
                        ? tr("Ready", "Completa", "Complet")
                        : tr(`${court.filter(Boolean).length} of 4`, `${court.filter(Boolean).length} de 4`, `${court.filter(Boolean).length} sur 4`)}
                    </div>
                  </div>
                  <div className="flex shrink-0 -space-x-1.5">
                    {court.map((seat, i) => (
                      <span key={i} title={seat && seat !== "taken" ? seat.name : undefined}
                        className={`flex size-9 items-center justify-center overflow-hidden rounded-full text-[12px] font-medium ring-2 ring-white ${
                          seat === null
                            ? "border border-dashed border-[var(--ink)]/30 bg-white text-transparent"
                            : seat !== "taken" && seat.me
                              ? "bg-[var(--gold)] text-[var(--ink)]"
                              : "bg-[var(--ink)] text-[var(--cream)]"}`}>
                        {seat && seat !== "taken"
                          ? seat.photo
                            ? <PlayerPhoto fallback={seat.name.slice(0, 1).toUpperCase()} src={photoSrc(seat.photo, 240)} alt={seat.name} className="h-full w-full object-cover" />
                            : seat.name.slice(0, 1).toUpperCase()
                          : null}
                      </span>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="mt-5 border-t border-[var(--ink)]/10 pt-4">
        <div className="text-[9.5px] uppercase tracking-[0.22em] text-[var(--gold)]">{tr("How it runs", "Cómo se juega", "Déroulement")}</div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink)]/86">{rule}</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink)]/86">
          {tr(
            `${plan.rounds} rounds of ${plan.roundMinutes} minutes, with ${plan.changeMinutes} minutes to change courts. Everyone plays every round.`,
            `${plan.rounds} rondas de ${plan.roundMinutes} minutos, con ${plan.changeMinutes} minutos para cambiar de pista. Todos juegan todas las rondas.`,
            `${plan.rounds} tours de ${plan.roundMinutes} minutes, avec ${plan.changeMinutes} minutes pour changer de terrain. Tout le monde joue à chaque tour.`,
          )}
        </p>
        {times.length > 0 && (
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 text-[13px] text-[var(--ink)]/86">
            {times.map((time, i) => (
              <li key={i} className="flex items-baseline justify-between gap-2 border-b border-[var(--ink)]/8 pb-1">
                <span className="text-[9.5px] uppercase tracking-[0.16em] text-[var(--ink)]/70">{tr(`Round ${i + 1}`, `Ronda ${i + 1}`, `Tour ${i + 1}`)}</span>
                <span className="tabular-nums">{clock(time)}</span>
              </li>
            ))}
          </ul>
        )}
        {!preview && (
          <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--ink)]/74">
            {tr("Places fill court by court. Pairs and the first round are drawn at the club.", "Las plazas se llenan pista a pista. Las parejas y la primera ronda se sortean en el club.", "Les places se remplissent terrain par terrain. Les paires et le premier tour sont tirés au club.")}
          </p>
        )}
      </div>
    </section>
  );
}
