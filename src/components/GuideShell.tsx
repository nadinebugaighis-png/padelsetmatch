import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";

const SIGNUP = { redirect: undefined, join: undefined, mode: "signup" } as const;

const COPY = {
  en: {
    join: "Join",
    app: "Get the app",
    games: "See open games in Madrid",
    terms: "Terms",
    privacy: "Privacy",
    how: "How it works",
    nav: [
      { to: "/about", label: "About" },
      { to: "/find-padel-partners-madrid", label: "Find players in Madrid" },
      { to: "/padel-apps-madrid", label: "Padel apps in Madrid" },
      { to: "/sobre-padelsetmatch", label: "Español" },
    ],
  },
  es: {
    join: "Únete",
    app: "Descargar la app",
    games: "Ver partidos abiertos en Madrid",
    terms: "Términos",
    privacy: "Privacidad",
    how: "Cómo funciona",
    nav: [
      { to: "/sobre-padelsetmatch", label: "Sobre la app" },
      { to: "/buscar-jugadores-padel-madrid", label: "Jugadores en Madrid" },
      { to: "/apps-padel-madrid", label: "Apps de pádel en Madrid" },
      { to: "/about", label: "English" },
    ],
  },
} as const;

/** Shared frame for the public English guide pages, so they read as one calm set. */
export function GuideShell({
  eyebrow,
  title,
  accent,
  lead,
  children,
  lang = "en",
}: {
  lang?: "en" | "es";
  eyebrow: string;
  title: string;
  accent?: string;
  lead: string;
  children: ReactNode;
}) {
  const c = COPY[lang];
  return (
    <main className="programme-page min-h-screen bg-[var(--paper)]" lang={lang}>
      <header className="px-5 sm:px-8 lg:px-16 pt-3 pb-2 flex items-center justify-between gap-3">
        <BrandMark />
        <Link
          to="/auth"
          search={SIGNUP}
          className="inline-flex shrink-0 items-center rounded-full bg-[var(--ink)] text-[var(--paper)] text-[12px] font-semibold uppercase tracking-[0.18em] px-4 py-2.5 hover:brightness-110 transition"
        >
          {c.join}
        </Link>
      </header>

      <section className="px-5 sm:px-8 lg:px-16 pt-10 pb-12 max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--ink)]/70">{eyebrow}</p>
        <h1 className="text-serif mt-4 text-[var(--ink)] leading-[1.02] tracking-[-0.015em] text-[2.1rem] sm:text-[2.9rem] lg:text-[3.4rem]">
          {title}
          {accent ? <span className="block text-[var(--ink)]/70">{accent}</span> : null}
        </h1>
        <p className="mt-5 text-[17px] leading-[1.6] text-[var(--ink)]/84">{lead}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/download"
            className="group inline-flex items-center gap-3 rounded-full bg-[var(--ink)] text-[var(--paper)] font-semibold uppercase tracking-[0.18em] text-[13px] pl-6 pr-3 py-3 hover:brightness-110 transition"
          >
            {c.app}
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--paper)]/15 group-hover:translate-x-0.5 transition">
              <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
          <Link
            to="/play/madrid"
            className="inline-flex items-center rounded-full border border-[var(--ink)]/20 text-[var(--ink)] font-semibold uppercase tracking-[0.16em] text-[12px] px-5 py-3 hover:bg-[var(--ink)]/5 transition"
          >
            {c.games}
          </Link>
        </div>
      </section>

      {children}

      <footer className="bg-[var(--ink)] text-[var(--paper)]">
        <div className="px-5 sm:px-8 lg:px-16 py-6 flex items-center justify-between gap-x-6 gap-y-3 flex-wrap">
          <Link to="/" className="text-sm tracking-wide">padelsetmatch.com</Link>
          <nav className="flex items-center gap-x-5 gap-y-2 flex-wrap text-xs text-[var(--paper)]/75">
            {c.nav.map((n) => (
              <Link key={n.to} to={n.to} className="hover:text-[var(--paper)]">{n.label}</Link>
            ))}
            <Link to="/how-it-works" className="hover:text-[var(--paper)]">{c.how}</Link>
            <Link to="/terms" className="hover:text-[var(--paper)]">{c.terms}</Link>
            <Link to="/privacy" className="hover:text-[var(--paper)]">{c.privacy}</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

export function GuideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-5 sm:px-8 lg:px-16 py-12 border-t border-[var(--ink)]/16">
      <div className="max-w-3xl">
        <h2 className="text-serif text-[1.7rem] sm:text-4xl text-[var(--ink)]">{title}</h2>
        <div className="mt-5 space-y-4 text-[15px] leading-[1.65] text-[var(--ink)]/82">{children}</div>
      </div>
    </section>
  );
}

/** Plain rows of "term: explanation", separated by hairlines. */
export function GuideRows({ rows }: { rows: { term: string; text: string }[] }) {
  return (
    <dl className="divide-y divide-[var(--ink)]/14 border-y border-[var(--ink)]/14">
      {rows.map((r) => (
        <div key={r.term} className="py-4 grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
          <dt className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--ink)]">{r.term}</dt>
          <dd className="min-w-0 text-[15px] leading-[1.6] text-[var(--ink)]/82">{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GuideQuestions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="space-y-6">
      {items.map((f) => (
        <div key={f.q}>
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">{f.q}</h3>
          <p className="mt-2 text-[15px] leading-[1.6] text-[var(--ink)]/82">{f.a}</p>
        </div>
      ))}
    </div>
  );
}

export const guideLink = "text-[var(--ink)] underline underline-offset-4 decoration-[var(--ink)]/40 hover:decoration-[var(--ink)]";
