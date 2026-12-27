import { createFileRoute, redirect } from "@tanstack/react-router";

// Preserve shared links while consolidating the public guides.
export const Route = createFileRoute("/padel-cerca-de-mi")({
  beforeLoad: () => { throw redirect({ to: "/sobre-padelsetmatch", statusCode: 301 }); },
});
