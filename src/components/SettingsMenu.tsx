import { Settings } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useI18n, useTr } from "@/lib/i18n";

export function SettingsMenu({ onSignOut }: { onSignOut: () => void }) {
  const { lang, setLang } = useI18n();
  const tr = useTr();
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label={tr("Settings", "Ajustes", "Paramètres")} className="flex size-10 items-center justify-center rounded-full text-[var(--ink)]/80 hover:bg-[var(--ink)]/5 focus-visible:outline-2 focus-visible:outline-offset-2">
        <Settings className="size-5" strokeWidth={1.8} />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={10} className="w-52 rounded-xl border-[var(--ink)]/18 bg-[var(--paper)] p-2 text-[var(--ink)]">
      <DropdownMenuLabel className="text-[10px] uppercase tracking-[0.16em]">{tr("Language", "Idioma", "Langue")}</DropdownMenuLabel>
      {(["en", "es", "fr"] as const).map((code) => <DropdownMenuItem key={code} onSelect={() => setLang(code)} className="min-h-10 cursor-pointer rounded-lg focus:bg-[var(--ink)]/5 focus:text-[var(--ink)]">
        <span className="flex-1">{code === "en" ? "English" : code === "es" ? "Español" : "Français"}</span>
        {lang === code && <span className="text-xs" aria-label={tr("Selected", "Seleccionado", "Sélectionné")}>✓</span>}
      </DropdownMenuItem>)}
      <DropdownMenuSeparator className="bg-[var(--ink)]/15" />
      <DropdownMenuItem onSelect={onSignOut} className="min-h-10 cursor-pointer rounded-lg focus:bg-[var(--ink)]/5 focus:text-[var(--ink)]">{tr("Sign out", "Cerrar sesión", "Se déconnecter")}</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}