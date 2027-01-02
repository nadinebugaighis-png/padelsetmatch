import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getMyProfile } from "@/lib/app.functions";
import { getCommunityDirectory } from "@/lib/communities.functions";
import { CommunityDirectoryList } from "@/components/CommunityDirectory";
import { useTr } from "@/lib/i18n";
import { searchDirectory, type Community } from "@/lib/communities";
import { Search } from "lucide-react";
import { loadOnboardingDraft } from "@/lib/onboarding-draft";

export const Route = createFileRoute("/app/choose-location")({
  head: () => ({
    meta: [
      { title: "Where do you play? · PadelSetMatch" },
      { name: "description", content: "Choose one or more padel clubs, universities, neighbourhoods or cities." },
      { property: "og:title", content: "Where do you play? · PadelSetMatch" },
      { property: "og:description", content: "Choose one or more padel clubs, universities, neighbourhoods or cities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ChooseLocation,
});

function ChooseLocation() {
  const tr = useTr();
  const navigate = useNavigate();
  const getProfile = useServerFn(getMyProfile);
  const getDirectory = useServerFn(getCommunityDirectory);
  const profileQ = useQuery({ queryKey: ["my-profile"], queryFn: () => getProfile(), retry: 2 });
  const dirQ = useQuery({ queryKey: ["community-directory"], queryFn: () => getDirectory(), staleTime: 60_000, retry: 2 });
  const [selected, setSelected] = useState<Community[]>([]);
  const selectedKeys = new Set(selected.map((c) => c.key));
  const [query, setQuery] = useState("");
  const shownDirectory = dirQ.data ? searchDirectory(dirQ.data, query) : null;
  const searchLabel = tr("Search your club or area", "Busca tu club o zona", "Cherche ton club ou ton quartier");

  // Players who already have a profile with a location never see this page.
  useEffect(() => {
    const p = profileQ.data;
    if (p && (p.locations?.length || p.zone)) navigate({ to: "/app/grid", replace: true });
    // A new player who already chose places and started their details is never asked again.
    else if (p === null && loadOnboardingDraft()?.locations?.length) navigate({ to: "/app/onboarding", search: {}, replace: true });
  }, [profileQ.data, navigate]);

  const toggle = (community: Community) => {
    setSelected((current) => current.some((c) => c.key === community.key)
      ? current.filter((c) => c.key !== community.key)
      : [...current, community]);
  };

  return (
    <div className="programme-page min-h-screen bg-[var(--paper)] px-6 pt-10 pb-36 text-[var(--ink)]">
      <div className="mx-auto w-full max-w-md">
        <p className="text-center text-[11px] uppercase tracking-[0.28em] text-[var(--ink)]/78">PadelSetMatch</p>
        <h1 className="mt-4 text-center font-serif text-[2rem] leading-tight">
          {tr("Where do you play?", "¿Dónde juegas?", "Où joues-tu ?")}
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-center text-[14px] leading-relaxed text-[var(--ink)]/82">
          {tr(
            "Choose your club, university or neighbourhood. You can pick more than one.",
            "Elige tu club, universidad o barrio. Puedes elegir más de uno.",
            "Choisis ton club, ton université ou ton quartier. Tu peux en choisir plusieurs.",
          )}
        </p>

        <div className="mt-8">
          {shownDirectory ? (
            <>
            <label className="mb-6 flex h-12 items-center gap-3 rounded-full border border-[var(--ink)]/20 bg-[var(--card)] px-5 focus-within:border-[var(--ink)]/55">
              <Search className="size-4 shrink-0 text-[var(--ink)]/70" strokeWidth={1.6} aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={searchLabel}
                placeholder={searchLabel}
                autoComplete="off"
                enterKeyHint="search"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] placeholder:text-[var(--ink)]/60 outline-hidden"
              />
            </label>
            {query.trim() !== "" && shownDirectory.countries.length === 0 && (
              <p className="mb-2 text-center text-[14px] leading-relaxed text-[var(--ink)]/82">
                {tr("Not on the list yet. Add it below and you are in.", "Aún no está en la lista. Añádelo abajo y listo.", "Pas encore dans la liste. Ajoute-le ci-dessous et c’est fait.")}
              </p>
            )}
            <CommunityDirectoryList
              directory={shownDirectory}
              onOpen={toggle}
              selectedKeys={selectedKeys}
              showConcierge={false}
              onStart={() => navigate({ to: "/app/onboarding", search: { loc: [], custom: true } })}
              startLabel={tr("Add a club, university or city", "Añade un club, universidad o ciudad", "Ajoute un club, une université ou une ville")}
            />
            </>
          ) : dirQ.isError ? (
            <div className="text-center">
              <button type="button" onClick={() => dirQ.refetch()} className="h-10 rounded-full border border-[var(--ink)]/30 px-5 text-[10.5px] uppercase tracking-[0.2em]">
                {tr("Try again", "Reintentar", "Réessayer")}
              </button>
            </div>
          ) : (
            <div className="space-y-3" aria-busy>
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-[var(--ink)]/[0.05]" />)}
            </div>
          )}
        </div>
      </div>

      <div data-bottom-ui className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--ink)]/[0.08] bg-[var(--paper)]/95 px-6 pt-3 backdrop-blur" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.9rem)" }}>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => navigate({ to: "/app/onboarding", search: { loc: selected.map((c) => c.location) } })}
          className="mx-auto flex h-12 w-full max-w-md items-center justify-center gap-2 rounded-full bg-[var(--ink)] text-[13px] tracking-[0.08em] text-[var(--paper)] transition active:scale-[0.99] disabled:opacity-40"
        >
          {selected.length === 0
            ? tr("Choose a place to continue", "Elige un lugar para continuar", "Choisis un lieu pour continuer")
            : tr("Continue", "Continuar", "Continuer")}
          {selected.length > 0 && <span className="rounded-full bg-[var(--paper)]/15 px-2 py-0.5 text-[11px]">{selected.length}</span>}
        </button>
      </div>
    </div>
  );
}
