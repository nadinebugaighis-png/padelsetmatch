import { createFileRoute, redirect } from "@tanstack/react-router";

// Preserve shared links while consolidating the public guides.
export const Route = createFileRoute("/buscar-jugadores-padel-madrid")({
  beforeLoad: () => { throw redirect({ to: "/sobre-padelsetmatch", statusCode: 301 }); },
});
