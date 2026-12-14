import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://padelsetmatch.com";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/about", changefreq: "monthly", priority: "0.9" },
          { path: "/find-padel-partners-madrid", changefreq: "weekly", priority: "0.9" },
          { path: "/padel-apps-madrid", changefreq: "monthly", priority: "0.8" },
          { path: "/sobre-padelsetmatch", changefreq: "monthly", priority: "0.9" },
          { path: "/buscar-jugadores-padel-madrid", changefreq: "weekly", priority: "0.9" },
          { path: "/apps-padel-madrid", changefreq: "monthly", priority: "0.8" },
          { path: "/padel-cerca-de-mi", changefreq: "weekly", priority: "0.9" },
          { path: "/play", changefreq: "daily", priority: "0.9" },
          { path: "/play/madrid", changefreq: "daily", priority: "0.9" },
          { path: "/free-padel-courts", changefreq: "monthly", priority: "0.9" },
          { path: "/pistas-de-padel-gratis", changefreq: "monthly", priority: "0.9" },

          { path: "/club/la-moraleja", changefreq: "weekly", priority: "0.9" },
          { path: "/download", changefreq: "monthly", priority: "0.8" },
          { path: "/how-it-works", changefreq: "monthly", priority: "0.7" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
