import { createFileRoute } from "@tanstack/react-router";
import { CompetitionForm } from "@/components/CompetitionForm";

export const Route = createFileRoute("/app/competitions/new")({
  head: () => ({ meta: [
    { title: "Organise a Pozo or Americana | PadelSetMatch" },
    { name: "description", content: "Organise a pozo or americana, set player places and invite your padel community." },
    { property: "og:title", content: "Organise a Pozo or Americana | PadelSetMatch" },
    { property: "og:description", content: "Organise a pozo or americana, set player places and invite your padel community." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CompetitionForm,
});
