import { createFileRoute, redirect } from "@tanstack/react-router";

// Preserve shared links while consolidating the public guides.
export const Route = createFileRoute("/padel-apps-madrid")({
  beforeLoad: () => { throw redirect({ to: "/about", statusCode: 301 }); },
});
