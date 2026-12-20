import { createFileRoute, Link } from "@tanstack/react-router";
import { LangSwitch, useTr } from "@/lib/i18n";

export const Route = createFileRoute("/league-poll")({
  head: () => ({ meta: [
    { title: "Liga amateur 2027 · La Moraleja · PadelSetMatch" },
    { name: "description", content: "Un partido semanal de enero a marzo, con final y fiesta. Sede y fechas propuestas. Vota en la app PadelSetMatch." },
    { property: "og:title", content: "Liga amateur 2027 · La Moraleja" },
    { property: "og:description", content: "¿Pareja fija o inscripción individual? Vota en la app PadelSetMatch." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: LeaguePollPage,
});

function LeaguePollPage() {
  const tr = useTr();
  return (
    <main className="min-h-screen bg-[var(--paper)] px-6 py-8 text-[var(--ink)]">
      <div className="mx-auto max-w-md">
        <div className="mb-10 flex justify-end"><LangSwitch /></div>
        <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/75">PadelSetMatch</p>
        <h1 className="mt-3 text-serif text-[40px] leading-[1.05]">{tr("Amateur League 2027", "Liga amateur 2027", "Ligue amateur 2027")}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--ink)]/85">
          {tr(
            "We are planning a league in La Moraleja, Madrid: one match a week from January to March, with a final and a party to close.",
            "Estamos preparando una liga en La Moraleja, Madrid: un partido por semana de enero a marzo, con final y fiesta de cierre.",
            "Nous préparons une ligue à La Moraleja, Madrid : un match par semaine de janvier à mars, avec une finale et une fête.",
          )}
        </p>
        <p className="mt-6 text-[15px] leading-relaxed">{tr("Members vote inside the app.", "Los miembros votan dentro de la app.", "Les membres votent dans l'app.")}</p>
        <Link to="/download" className="mt-6 flex h-12 items-center justify-center rounded-full bg-[var(--ink)] text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--paper)]">
          {tr("Get the app", "Descarga la app", "Télécharger l'app")}
        </Link>
      </div>
    </main>
  );
}
