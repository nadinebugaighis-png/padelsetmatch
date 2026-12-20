import { createFileRoute } from "@tanstack/react-router";
import { LeaguePoll } from "@/components/LeaguePoll";
import { LangSwitch } from "@/lib/i18n";

export const Route = createFileRoute("/league-poll")({
  head: () => ({ meta: [
    { title: "Liga amateur 2027 · La Moraleja · PadelSetMatch" },
    { name: "description", content: "¿Pareja fija o inscripción individual? Un partido semanal durante tres meses. Sede y fechas propuestas. Vota en un toque." },
    { property: "og:title", content: "Liga amateur 2027 · La Moraleja" },
    { property: "og:description", content: "¿Pareja fija o inscripción individual? Vota en un toque. Sede y fechas por confirmar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: LeaguePollPage,
});
function LeaguePollPage() {
  return <main className="min-h-screen bg-[var(--paper)] px-5 py-8"><div className="mx-auto max-w-md"><div className="mb-5 flex justify-end"><LangSwitch /></div><LeaguePoll source="web" /></div></main>;
}