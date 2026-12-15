import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getIsAdmin } from "@/lib/admin.functions";
import { Switch } from "@/components/ui/switch";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ImagePlus, Minus, Plus } from "lucide-react";
import { PozoBoard } from "@/components/PozoBoard";
import { EVENT_LENGTHS, MAX_COURTS, MIN_COURTS, PLAYERS_PER_COURT, clampCourts, courtsForCapacity, eventMinutes, structuredFormat } from "@/lib/pozo-plan";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MatchDateTimePicker } from "@/components/MatchDateTimePicker";
import { useTr, useI18n } from "@/lib/i18n";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { COMPETITION_FORMATS, clampCompetitionCapacity, formatLabel, myProfileId, safeSignupUrl, safeWhatsAppUrl } from "@/lib/competitions";

import type { Database } from "@/integrations/supabase/types";
import { format as formatDate } from "date-fns";
const label = "text-[10px] uppercase tracking-[0.22em] text-[var(--ink)]/82";

type Competition = Database["public"]["Tables"]["competitions"]["Row"];

export function CompetitionForm({ initial, onDone }: { initial?: Competition; onDone?: (id: string) => void | Promise<void> }) {
  const tr = useTr();
  const navigate = useNavigate();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [format, setFormat] = useState<string>(initial?.format ?? "pozo");
  const [club, setClub] = useState(initial?.club_name ?? "");
  const [start, setStart] = useState(initial ? formatDate(new Date(initial.starts_at), "yyyy-MM-dd\'T\'HH:mm") : "");
  const [end, setEnd] = useState(initial?.ends_at ? formatDate(new Date(initial.ends_at), "yyyy-MM-dd\'T\'HH:mm") : "");
  const [capacity, setCapacity] = useState(initial?.capacity ?? 16);
  // Pozos and americanas are planned by courts and length; the app works out the rest.
  const [courts, setCourts] = useState(initial ? courtsForCapacity(initial.capacity) : 4);
  const [length, setLength] = useState<number>(() => {
    const minutes = initial ? eventMinutes(initial.starts_at, initial.ends_at) : 120;
    return EVENT_LENGTHS.reduce((best, option) => (Math.abs(option - minutes) < Math.abs(best - minutes) ? option : best), 120);
  });
  const { lang } = useI18n();
  const locale = lang === "es" ? "es" : lang === "fr" ? "fr" : "en-GB";
  const [level, setLevel] = useState(initial?.level_note ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [poster, setPoster] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [hosted, setHosted] = useState(initial?.hosted ?? false);
  const [inApp, setInApp] = useState(initial?.in_app_signup ?? true);
  const [signupUrl, setSignupUrl] = useState(initial?.signup_url ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp_url ?? "");
  const checkAdmin = useServerFn(getIsAdmin);
  const { data: isAdmin } = useQuery({ queryKey: ["is-admin"], queryFn: () => checkAdmin(), retry: false });

  const takesSignups = inApp || hosted;
  const structured = structuredFormat(format);
  const places = courts * PLAYERS_PER_COURT;

  async function submit() {
    if (title.trim().length < 2 || !club.trim() || !start) {
      toast.error(tr("Add a name, a club and a start date.", "Añade nombre, club y fecha de inicio.", "Ajoute un nom, un club et une date."));
      return;
    }
    const link = signupUrl.trim() ? safeSignupUrl(signupUrl) : null;
    if (signupUrl.trim() && !link) {
      toast.error(tr("Check the sign-up link", "Revisa el enlace de inscripción", "Vérifie le lien d'inscription"));
      return;
    }
    const wa = whatsapp.trim() ? safeWhatsAppUrl(whatsapp) : null;
    if (whatsapp.trim() && !wa) {
      toast.error(tr("Check the WhatsApp group link", "Revisa el enlace del grupo de WhatsApp", "Vérifie le lien du groupe WhatsApp"));
      return;
    }
    setSaving(true);
    try {
      const profileId = await myProfileId();
      if (!profileId) throw new Error(tr("Please sign in first", "Inicia sesión primero", "Connecte-toi d'abord"));
      let posterPath: string | null = initial?.poster_path ?? null;
      let uploadedPath: string | null = null;
      if (poster) {
        const { data: u } = await supabase.auth.getUser();
        // Shrink big phone pictures first so the poster appears quickly for everyone.
        const small = await shrinkPhoto(poster, { maxSide: 1600, minBytes: 600 * 1024, name: "poster.jpg" });
        const ext = (small.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!u.user) throw new Error("Please sign in first");
        const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("competition-posters").upload(path, small, { contentType: small.type });
        if (upErr) throw upErr;
        posterPath = path;
        uploadedPath = path;
      }
      const values = {
        title: title.trim(),
        format,
        club_name: club.trim(),
        starts_at: new Date(start).toISOString(),
        ends_at: structured
          ? new Date(new Date(start).getTime() + length * 60000).toISOString()
          : end ? new Date(end).toISOString() : null,
        capacity: !takesSignups ? 16 : structured ? places : clampCompetitionCapacity(capacity),
        hosted: isAdmin ? hosted : (initial?.hosted ?? false),
        in_app_signup: takesSignups,
        signup_url: takesSignups ? null : link,
        level_note: level.trim() || null,
        description: description.trim() || null,
        poster_path: posterPath,
        whatsapp_url: wa,
      };
      const query = initial
        ? supabase.from("competitions").update(values).eq("id", initial.id)
        : supabase.from("competitions").insert({ ...values, creator_profile_id: profileId });
      const { data, error } = await query.select("id").single();
      if (error) {
        if (uploadedPath) await supabase.storage.from("competition-posters").remove([uploadedPath]);
        throw error;
      }
      if (uploadedPath && initial?.poster_path && initial.poster_path !== uploadedPath) {
        await supabase.storage.from("competition-posters").remove([initial.poster_path]);
      }
      toast.success(initial ? tr("Changes saved", "Cambios guardados", "Modifications enregistrées") : tr("Event published", "Evento publicado", "Événement publié"));
      if (onDone) { await onDone(data.id); return; }
      navigate({ to: "/app/competitions/$competitionId", params: { competitionId: data.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Could not save it", "No se pudo guardar", "Impossible d’enregistrer"));
    } finally { setSaving(false); }
  }

  return (
    <div className="programme-page min-h-[calc(100vh-4rem)]">
      <div className="max-w-md mx-auto px-4 pt-3 pb-24 space-y-5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => initial && onDone ? onDone(initial.id) : navigate({ to: "/app/competitions" })} aria-label={tr("Back", "Atrás", "Retour")}><ArrowLeft /></Button>
          <h1 className="min-w-0 text-serif text-xl leading-tight text-foreground">{initial ? tr("Edit event", "Editar evento", "Modifier l’événement") : tr("Organise a pozo or americana", "Organizar pozo o americana", "Organiser un pozo ou une americana")}</h1>
        </div>

        <div className="space-y-1.5">
          <div className={label}>{tr("Format", "Formato", "Format")}</div>
          <div className="flex flex-wrap gap-1.5">
            {COMPETITION_FORMATS.map((f) => (
              <Button variant="outline" key={f} type="button" onClick={() => setFormat(f)}
                className={`rounded-full border px-3 py-1.5 text-xs ${format === f ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--cream)]" : "border-[var(--ink)]/20 text-[var(--ink)]"}`}>
                {formatLabel(f, tr)}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className={label}>{tr("Name", "Nombre", "Nom")}</div>
          <Input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder={tr("Event name", "Nombre del evento", "Nom de l’événement")} />
        </div>
        <div className="space-y-1.5">
          <div className={label}>{tr("Club", "Club", "Club")}</div>
          <Input value={club} maxLength={120} onChange={(e) => setClub(e.target.value)} placeholder={tr("Club or court name", "Nombre del club o pista", "Nom du club ou du court")} />
        </div>
        <div className="space-y-1.5">
          <div className={label}>{tr("Starts", "Empieza", "Début")}</div>
          <MatchDateTimePicker value={start} onChange={setStart} />
        </div>
        {structured ? (
          <div className="space-y-1.5">
            <div className={label}>{tr("How long", "Duración", "Durée")}</div>
            <div className="grid grid-cols-3 gap-2">
              {EVENT_LENGTHS.map((minutes) => (
                <Button variant="outline" key={minutes} type="button" aria-pressed={length === minutes} onClick={() => setLength(minutes)}
                  className={`h-11 rounded-full border text-sm ${length === minutes ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--cream)] hover:bg-[var(--ink)] hover:text-[var(--cream)]" : "border-[var(--ink)]/20 bg-white text-[var(--ink)]"}`}>
                  {minutes === 90 ? "1 h 30" : minutes === 120 ? "2 h" : "2 h 30"}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className={label}>{tr("Ends (optional, for leagues)", "Termina (opcional, para ligas)", "Fin (optionnel, pour les ligues)")}</div>
            <MatchDateTimePicker value={end} onChange={setEnd} />
          </div>
        )}
        {isAdmin && (
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--gold)]/45 bg-white px-4 py-3">
            <span>
              <span className="block text-sm font-medium text-[var(--ink)]">{tr("Hosted by PadelSetMatch", "Organizada por PadelSetMatch", "Organisée par PadelSetMatch")}</span>
              <span className="block text-xs text-[var(--ink)]/78">{tr("Players register in the app", "Los jugadores se inscriben en la app", "Les joueurs s'inscrivent dans l'app")}</span>
            </span>
            <Switch checked={hosted} onCheckedChange={setHosted} />
          </label>
        )}
        <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--ink)]/16 bg-white px-4 py-3">
          <span>
            <span className="block text-sm font-medium text-[var(--ink)]">{tr("Players sign up in the app", "Inscripción en la app", "Inscription dans l'app")}</span>
            <span className="block text-xs text-[var(--ink)]/78">{tr("You can invite players and share it on WhatsApp", "Podrás invitar jugadores y compartirla por WhatsApp", "Tu pourras inviter des joueurs et la partager sur WhatsApp")}</span>
          </span>
          <Switch checked={takesSignups} disabled={hosted} onCheckedChange={setInApp} />
        </label>
        {takesSignups && structured && (
          <div className="space-y-1.5">
            <div className={label}>{tr("Courts", "Pistas", "Terrains")}</div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--ink)]/16 bg-white px-3 py-2.5">
              <Button type="button" variant="outline" size="icon" disabled={courts <= MIN_COURTS} onClick={() => setCourts(clampCourts(courts - 1))}
                aria-label={tr("One court fewer", "Una pista menos", "Un terrain de moins")} className="size-11 shrink-0 rounded-full border-[var(--ink)]/20"><Minus className="size-4" /></Button>
              <div className="min-w-0 text-center" aria-live="polite">
                <div className="text-serif text-[24px] leading-none text-[var(--ink)]">{tr(`${courts} courts`, `${courts} pistas`, `${courts} terrains`)}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[var(--ink)]/78">{tr(`${places} players`, `${places} jugadores`, `${places} joueurs`)}</div>
              </div>
              <Button type="button" variant="outline" size="icon" disabled={courts >= MAX_COURTS} onClick={() => setCourts(clampCourts(courts + 1))}
                aria-label={tr("One court more", "Una pista más", "Un terrain de plus")} className="size-11 shrink-0 rounded-full border-[var(--ink)]/20"><Plus className="size-4" /></Button>
            </div>
          </div>
        )}
        {takesSignups && structured && (
          <div className="-mt-1">
            <PozoBoard preview format={structured} capacity={places} signedUp={0} minutes={length} startsAt={start ? new Date(start).toISOString() : null} players={[]} locale={locale} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          {takesSignups && !structured && (
            <div className="space-y-1.5">
              <div className={label}>{tr("Players", "Jugadores", "Joueurs")}</div>
              <Input type="number" inputMode="numeric" min={4} max={128} value={capacity} onChange={(e) => setCapacity(Number(e.target.value) || 0)} onBlur={() => setCapacity(clampCompetitionCapacity(capacity))} />
            </div>
          )}
          <div className={`space-y-1.5 ${takesSignups && !structured ? "" : "col-span-2"}`}>
            <div className={label}>{tr("Level (optional)", "Nivel (opcional)", "Niveau (optionnel)")}</div>
            <Input value={level} maxLength={60} onChange={(e) => setLevel(e.target.value)} placeholder={tr("All levels", "Todos los niveles", "Tous niveaux")} />
          </div>
        </div>
        {!takesSignups && (
          <div className="space-y-1.5">
            <div className={label}>{tr("Sign-up link (optional)", "Enlace de inscripción (opcional)", "Lien d'inscription (optionnel)")}</div>
            <Input value={signupUrl} maxLength={500} inputMode="url" onChange={(e) => setSignupUrl(e.target.value)} placeholder="playtomic.com/…" />
          </div>
        )}
        <div className="space-y-1.5">
          <div className={label}>{tr("WhatsApp group (optional)", "Grupo de WhatsApp (opcional)", "Groupe WhatsApp (optionnel)")}</div>
          <Input value={whatsapp} maxLength={300} inputMode="url" onChange={(e) => setWhatsapp(e.target.value)} placeholder="chat.whatsapp.com/…" />
        </div>
        <div className="space-y-1.5">
          <div className={label}>{tr("Details (optional)", "Detalles (opcional)", "Détails (optionnel)")}</div>
          <Textarea value={description} maxLength={1500} rows={4} onChange={(e) => setDescription(e.target.value)} placeholder={tr("Price, prizes, dress code, how pairs are made", "Precio, premios, dress code, cómo se forman las parejas", "Prix, lots, tenue, formation des paires")} />
        </div>
        <div className="space-y-1.5">
          <div className={label}>{tr("Poster (optional)", "Cartel (opcional)", "Affiche (optionnelle)")}</div>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--ink)]/25 px-3 py-3 text-sm text-[var(--ink)]/80">
            <ImagePlus className="size-4" />
            <span className="truncate">{poster ? poster.name : initial?.poster_path ? tr("Replace poster", "Cambiar cartel", "Remplacer l’affiche") : tr("Add a poster image", "Añadir imagen del cartel", "Ajouter une affiche")}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setPoster(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <Button className="w-full" disabled={saving} onClick={submit}>{saving ? tr("Saving…", "Guardando…", "Enregistrement…") : initial ? tr("Save changes", "Guardar cambios", "Enregistrer") : tr("Publish", "Publicar", "Publier")}</Button>
      </div>
    </div>
  );
}
