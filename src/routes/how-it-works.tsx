import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep published links working without retaining the retired page.
export const Route = createFileRoute("/how-it-works")({
  beforeLoad: () => {
    throw redirect({ to: "/about", statusCode: 301 });
  },
});
