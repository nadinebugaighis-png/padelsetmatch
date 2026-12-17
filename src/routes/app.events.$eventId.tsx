import { askForPushAfterMatch } from "@/lib/ask-push";
import { askConfirm } from "@/lib/confirm";
import { photoSrc } from "@/lib/photo-src";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { useEffect, useRef, useState } from "react";
import { draftAfterSuccessfulSend } from "@/lib/qa-safety";
import { HoldMenu } from "@/components/HoldMenu";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { getIsAdmin } from "@/lib/admin.functions";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { clubBookingLink, clubWhatsappBooking } from "@/lib/club-booking";
import { ClubWhatsAppBooking } from "@/components/ClubWhatsAppBooking";
import {
  cancelMatchEvent,
  claimMatchInviteByToken,
  createMatchInviteLink,
  createShortLink,
  deleteEventMessage,
  deleteMatchEvent,
  editEventMessage,
  getMatchEvent,
  inviteToMatchEvent,
  joinMatchEvent,
  leaveMatchEvent,
  listEventMessages,
  listInvitableConnections,
  respondToMatchInvite,
  revokeMatchInvite,
  sendEventMessage,
  markEventChatRead,
  transferMatchHost,
  updateMatchEvent,
} from "@/lib/match-events.functions";
import { toast } from "sonner";
import { genderRuleAllows, genderRuleLabel, matchDuration, matchEndsAt, matchShareText, playtomicJoinLink } from "@/lib/match-rules";
import { levelRating, matchLevelLabel, playerLevel } from "@/lib/level-label";
import { mapLinks, openInMaps } from "@/lib/maps";
import { isNative, nativeShare as shareNatively, openExternal, openWhatsAppShare } from "@/lib/native";
import { MessageText } from "@/components/MessageText";
import { SeenTick } from "@/components/SeenMark";
import { seenByEveryone, type ChatReader } from "@/lib/chat-seen";
import { AddToCalendar } from "@/components/AddToCalendar";
import { canAddToCalendar } from "@/lib/match-calendar";
import { Calendar, MapPin, Users, Send, ExternalLink, ArrowLeft, Share2, Pencil, Trash2, X, Check, UserPlus, Plus, Clock, MessageCircle, LogOut } from "lucide-react";
import { useTr, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/events/$eventId")({
  head: () => ({ meta: [{ title: "Match hub \u00b7 PadelSetMatch" }, { name: "description", content: "View your padel match, player lineup and match conversation." }, { property: "og:title", content: "Match hub \u00b7 PadelSetMatch" }, { property: "og:description", content: "View your padel match, player lineup and match conversation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { i?: string } => ({
    i: typeof s.i === "string" ? s.i : undefined,
  }),
  component: EventRoute,
  errorComponent: ({ error }) => <div className="p-6 text-[var(--ink)]/80">{error instanceof Error ? error.message : String(error)}</div>,
  notFoundComponent: () => <NotFoundBlock />,
});

function NotFoundBlock() {
  const tr = useTr();
  return <div className="p-6 text-[var(--ink)]/80">{tr("Not found", "No encontrado", "Introuvable")}</div>;
}

function EventRoute() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path.endsWith("/edit")) return <Outlet />;
  return <EventDetail />;
}

function fmtWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shareOrigin() {
  if (typeof window === "undefined") return "https://padelsetmatch.com";
  const { hostname, origin } = window.location;
  if (hostname === "localhost" || hostname.includes("preview--") || hostname.includes("id-preview--")) {
    return "https://padelsetmatch.com";
  }
  return origin;
}

function EventDetail() {
  const { eventId } = Route.useParams();
  const { i: inviteToken } = Route.useSearch();
  const navigate = useNavigate();
  const tr = useTr();
  const { label } = useI18n();
  const qc = useQueryClient();
  const checkAdmin = useServerFn(getIsAdmin);
  const get = useServerFn(getMatchEvent);
  const join = useServerFn(joinMatchEvent);
  const leave = useServerFn(leaveMatchEvent);
  const cancel = useServerFn(cancelMatchEvent);
  const deleteEvent = useServerFn(deleteMatchEvent);
  const update = useServerFn(updateMatchEvent);
  const listMsgs = useServerFn(listEventMessages);
  const sendMsg = useServerFn(sendEventMessage);
  const editMsg = useServerFn(editEventMessage);
  const deleteMsg = useServerFn(deleteEventMessage);
  const invitePeople = useServerFn(inviteToMatchEvent);
  const createInviteLink = useServerFn(createMatchInviteLink);
  const shorten = useServerFn(createShortLink);
  const listConns = useServerFn(listInvitableConnections);
  const respondInvite = useServerFn(respondToMatchInvite);
  const revokeInvite = useServerFn(revokeMatchInvite);
  const claimInvite = useServerFn(claimMatchInviteByToken);
  const transferHost = useServerFn(transferMatchHost);
  const [transferOpen, setTransferOpen] = useState(false);

  // Auto-claim a share-link invite token if present on this URL, then strip it
  useEffect(() => {
    if (!inviteToken) return;
    let cancelled = false;
    (async () => {
      try {
        await claimInvite({ data: { token: inviteToken } });
      } catch { /* ignore, token may be already claimed or invalid */ }
      if (cancelled) return;
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      navigate({ to: "/app/events/$eventId", params: { eventId }, search: {}, replace: true });
    })();
    return () => { cancelled = true; };
  }, [inviteToken, claimInvite, eventId, navigate, qc]);


  const eventQ = useQuery({
    queryKey: ["event", eventId],
    queryFn: async () => {
      try {
        return await get({ data: { id: eventId } });
      } catch (err: any) {
        // Swallow transient auth errors during sign-out; the auth gate will redirect.
        if (String(err?.message ?? "").includes("Unauthorized")) return { event: null, me: null };
        throw err;
      }
    },
    retry: false,
    refetchOnWindowFocus: true,
  });

  const isAdminQ = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => checkAdmin(),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const isAdmin = isAdminQ.data === true;

  const msgsQ = useQuery({
    queryKey: ["event-msgs", eventId],
    queryFn: () => listMsgs({ data: { id: eventId } }),
    enabled: !!eventQ.data?.me?.iAmParticipant,
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!eventQ.data?.me?.iAmParticipant) return;
    const ch = supabase
      .channel(`ev-msgs-${eventId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "match_event_messages", filter: `match_event_id=eq.${eventId}` }, () => {
        qc.invalidateQueries({ queryKey: ["event-msgs", eventId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "match_event_participants", filter: `match_event_id=eq.${eventId}` }, () => {
        qc.invalidateQueries({ queryKey: ["event", eventId] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [eventId, eventQ.data?.me?.iAmParticipant, qc]);

  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [shortShareUrl, setShortShareUrl] = useState<string | null>(null);
  const [shortShareBusy, setShortShareBusy] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [msgsQ.data?.messages.length]);

  // Mark the chat as read only while it is actually on screen.
  const markChatRead = useServerFn(markEventChatRead);
  const [chatVisible, setChatVisible] = useState(false);
  const chatReady = !!msgsQ.data;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !chatReady) return;
    const io = new IntersectionObserver((entries) => setChatVisible(entries.some((x) => x.isIntersecting)), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [chatReady]);
  const msgCount = msgsQ.data?.messages.length ?? 0;
  useEffect(() => {
    if (!chatVisible || msgCount === 0) return;
    markChatRead({ data: { id: eventId } }).catch(() => {});
  }, [chatVisible, msgCount, eventId, markChatRead]);

  const shareUrl = `${shareOrigin()}/m/${eventId}`;

  // Create a short link for the share sheet so the WhatsApp preview and link stay compact.
  // MUST be declared before any early return so React sees the same hook order every render.
  useEffect(() => {
    if (!shareOpen) {
      setShortShareUrl(null);
      return;
    }
    let cancelled = false;
    setShortShareBusy(true);
    shorten({ data: { targetUrl: shareUrl } })
      .then((r) => {
        if (!cancelled) setShortShareUrl(`${shareOrigin()}${r.shortUrl}`);
      })
      .catch(() => {
        if (!cancelled) setShortShareUrl(shareUrl);
      })
      .finally(() => {
        if (!cancelled) setShortShareBusy(false);
      });
    return () => { cancelled = true; };
  }, [shareOpen, shareUrl, shorten]);

  if (eventQ.isLoading) return <div className="p-6 text-center text-[var(--ink)]/82">{tr("Loading…", "Cargando…", "Chargement…")}</div>;
  const event: any = eventQ.data?.event;
  const me = eventQ.data?.me;
  if (!event) return <div className="p-6 text-center text-[var(--ink)]/82">{tr("Match not found", "Partido no encontrado", "Match introuvable")}</div>;

  const mapPlace = {
    query: [event.club_name, event.club_address || event.city].filter(Boolean).join(" "),
    placeId: event.club_place_id as string | null,
  };
  const mapsUrl = mapLinks(mapPlace).web;
  const shareWhen = event.time_tbd
    ? new Date(event.starts_at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })
    : fmtWhen(event.starts_at);
  const shareText = matchShareText({
    clubName: event.club_name, when: shareWhen, freeCourt: !!event.free_court,
    isClass: !!event.is_class, coach: event.is_class ? event.host?.first_name ?? null : null,
    fee: event.class_fee ?? null, spotsLeft: Math.max(0, (event.capacity ?? 4) - (event.filled ?? 0)),
  }, tr);

  const displayShareUrl = shortShareUrl || shareUrl;

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(displayShareUrl);
      toast.success(tr("Share link copied", "Enlace copiado", "Lien copié"));
    } catch {
      toast.error(tr("Could not copy the link", "No se pudo copiar el enlace", "Impossible de copier le lien"));
    }
  };

  const onNativeShare = async () => {
    const outcome = await shareNatively({ title: "PadelSetMatch", text: shareText, url: displayShareUrl });
    if (outcome === "copied") toast.success(tr("Share link copied", "Enlace copiado", "Lien copié"));
    if (outcome === "unavailable") toast.error(tr("Could not share. Copy the link instead.", "No se pudo compartir. Copia el enlace.", "Impossible de partager. Copie le lien."));
  };

  const genderLabel = genderRuleLabel(event.gender_rule, tr);
  // Shared from Playtomic: players join there, so in-app joining is off.
  const ptLink = playtomicJoinLink(event);
  const canJoin =
    !ptLink && !me?.iAmPlaying && event.status === "open" && event.needs > 0 &&
    genderRuleAllows(event.gender_rule, me?.gender);

  const openPlaytomic = (placement: string) => {
    if (!ptLink) return;
    window.__lovableEvents?.track?.("project.playtomic_match_join_clicked", { placement });
    void openExternal(ptLink);
  };

  const onMarkFull = async () => {
    try {
      await update({ data: { id: eventId, extra_confirmed: Math.min(3, (event.extra_confirmed ?? 0) + event.needs) } });
      toast.success(tr("Marked as full", "Marcado como completo", "Marqué complet"));
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      qc.invalidateQueries({ queryKey: ["open-events"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Could not update", "No se pudo actualizar", "Mise à jour impossible"));
    }
  };

  const onJoin = async () => {
    try {
      const res = await join({ data: { id: eventId } });
      askForPushAfterMatch(tr);
      if (res?.becameHost) {
        toast.success(tr("You're in, and you're the host", "Estás dentro y organizas tú", "Tu es inscrit·e et tu organises"), {
          description: tr("You joined first, so you can edit it and share it.", "Llegaste primero, así que puedes editarlo y compartirlo.", "Tu es arrivé·e en premier : tu peux le modifier et le partager."),
        });
      } else {
        toast.success(tr("You're in!", "¡Estás dentro!", "Tu es inscrit·e !"));
      }
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      qc.invalidateQueries({ queryKey: ["open-events"] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast.error(msg || tr("Could not join", "No te pudimos unir", "Impossible de rejoindre"));
    }

  };

  const onLeave = async () => {
    const leaveMsg = me?.iAmHost && event.auto_slot_id
      ? tr("Leave this match? Your spot opens up and the next player becomes the host.", "¿Salir de este partido? Tu plaza quedará libre y el siguiente jugador pasará a organizar.", "Quitter ce match ? Ta place se libère et le joueur suivant devient l'organisateur.")
      : me?.iAmHost
      ? tr("Stop playing in this match? Your spot opens up and you stay as organiser.", "¿Dejar de jugar en este partido? Tu plaza quedará libre y seguirás como organizadora.", "Ne plus jouer dans ce match ? Ta place se libère et tu restes organisateur·rice.")
      : tr("Leave this match? Your spot will open up for someone else.", "¿Salir de este partido? Tu plaza quedará libre para otro jugador.", "Quitter ce match ? Ta place sera libérée pour un autre joueur.");
    if (!await askConfirm(leaveMsg)) return;
    try {
      await leave({ data: { id: eventId } });
      toast.success(tr("You left the match. Thanks for letting the group know.", "Has salido del partido. Gracias por avisar al grupo.", "Tu as quitté le match. Merci d'avoir prévenu le groupe."));
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      qc.invalidateQueries({ queryKey: ["open-events"] });
      qc.invalidateQueries({ queryKey: ["my-events"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Could not leave, please try again.", "No se pudo salir, inténtalo de nuevo.", "Impossible de quitter, réessaie."));
    }
  };

  const othersJoined = !!event && (
    (event.participants ?? []).some((p: any) => p.profile_id !== event.host_profile_id) ||
    (event.guests?.length ?? 0) > 0
  );

  const onCancel = async () => {
    if (!await askConfirm(tr("Cancel this match? Everyone who joined will be notified.", "¿Cancelar este partido? Avisaremos a todos los que se apuntaron.", "Annuler ce match ? Tous les inscrits seront prévenus."))) return;
    await cancel({ data: { id: eventId } });
    toast.success(tr("Match cancelled", "Partido cancelado", "Match annulé"));
    navigate({ to: "/app/events" });
  };

  const onDelete = async () => {
    if (!await askConfirm(tr("Delete this match permanently? This cannot be undone.", "¿Borrar este partido para siempre? No se puede deshacer.", "Supprimer ce match définitivement ? Irréversible."))) return;
    try {
      await deleteEvent({ data: { id: eventId } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Couldn't delete", "No se pudo borrar", "Impossible de supprimer"));
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      return;
    }
    toast.success(tr("Match deleted", "Partido borrado", "Match supprimé"));
    qc.invalidateQueries({ queryKey: ["open-events"] });
    navigate({ to: "/app/events" });
  };

  const onSend = async () => {
    const body = text.trim();
    if (!body) return;
    try {
      await sendMsg({ data: { id: eventId, body } });
      setText((current) => draftAfterSuccessfulSend(current, body));
      qc.invalidateQueries({ queryKey: ["event-msgs", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Send failed", "No se pudo enviar", "Échec de l'envoi"));
    }
  };

  const onSaveMessage = async () => {
    if (!editingId) return;
    const body = editingText.trim();
    if (!body) return;
    try {
      await editMsg({ data: { messageId: editingId, body } });
      setEditingId(null);
      setEditingText("");
      qc.invalidateQueries({ queryKey: ["event-msgs", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Couldn't edit", "No se pudo editar", "Impossible de modifier"));
    }
  };

  const onDeleteMessage = async (messageId: string) => {
    if (!await askConfirm(tr("Delete this message?", "¿Borrar este mensaje?", "Supprimer ce message ?"))) return;
    try {
      await deleteMsg({ data: { messageId } });
      qc.invalidateQueries({ queryKey: ["event-msgs", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Couldn't delete", "No se pudo borrar", "Impossible de supprimer"));
    }
  };

  const onToggleBooked = async () => {
    await update({ data: { id: eventId, court_booked: !event.court_booked } });
    qc.invalidateQueries({ queryKey: ["event", eventId] });
  };

  const onTransferHost = async (newHostProfileId: string, name: string) => {
    if (!await askConfirm(tr(`Pass hosting to ${name}? You'll stay in the match as a player.`, `¿Pasar la organización a ${name}? Seguirás en el partido como jugador.`, `Passer l'organisation à ${name} ? Tu resteras dans le match comme joueur.`))) return;
    try {
      await transferHost({ data: { id: eventId, new_host_profile_id: newHostProfileId } });
      toast.success(tr("Hosting passed", "Organización traspasada", "Organisation transférée"));
      setTransferOpen(false);
      qc.invalidateQueries({ queryKey: ["event", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Couldn't transfer", "No se pudo traspasar", "Impossible de transférer"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-md sm:max-w-2xl lg:max-w-3xl max-w-[100dvw] overflow-x-hidden px-5 sm:px-6 py-4 sm:py-6 pb-32">

      <div className="flex items-center justify-between mb-3">
        <Link to="/app/events" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--ink)]/80 hover:text-[var(--ink)] transition-colors">
          <ArrowLeft className="w-4 h-4" /> {tr("Matches", "Partidos", "Matches")}
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label={tr("Share", "Compartir", "Partager")}
            className="h-9 w-9 grid place-items-center rounded-full text-[var(--ink)] hover:bg-[var(--ink)]/5"
          >
            <Share2 className="w-4 h-4" />
          </button>
          {me && event.status !== "cancelled" && (!ptLink || me.iAmHost) && (
            <button
              type="button"
              onClick={() => navigate({ to: "/app/events/$eventId/edit", params: { eventId } })}
              aria-label={tr("Edit match", "Editar partido", "Modifier le match")}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--ink)]/22 bg-white text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--ink)]/5"
            >
              <Pencil className="w-3.5 h-3.5" /> {tr("Edit", "Editar", "Modifier")}
            </button>
          )}
        </div>
      </div>

      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--ink)]/45 px-4 pb-4 pt-10"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tr("Share match", "Compartir partido", "Partager le match")}
            className="w-full max-w-md rounded-2xl border border-[var(--ink)]/16 bg-[var(--paper-2)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-widest text-[var(--ink)]">{tr("Share match", "Compartir partido", "Partager le match")}</div>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-full border border-[var(--ink)]/22 px-3 py-1 text-xs uppercase tracking-widest text-[var(--ink)]/80"
              >
                {tr("Close", "Cerrar", "Fermer")}
              </button>
            </div>
            <input
              readOnly
              value={displayShareUrl}
              onFocus={(e) => e.currentTarget.select()}
              disabled={shortShareBusy}
              className="mt-4 w-full rounded-full border border-[var(--ink)]/22 bg-white px-4 py-2 text-sm text-[var(--ink)] outline-none disabled:opacity-60"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={displayShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[var(--ink)] px-4 py-3 text-center text-xs font-semibold uppercase tracking-widest text-[var(--paper)]"
              >
                {tr("Open link", "Abrir enlace", "Ouvrir le lien")}
              </a>
              <button
                type="button"
                onClick={copyShareLink}
                className="rounded-full border border-[var(--ink)]/25 px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[var(--ink)]"
              >
                {tr("Copy link", "Copiar enlace", "Copier le lien")}
              </button>
            </div>
            {(isNative() || (typeof navigator !== "undefined" && "share" in navigator)) && (
              <button
                type="button"
                onClick={onNativeShare}
                className="mt-2 w-full rounded-full border border-[var(--ink)]/22 px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[var(--ink)]/88"
              >
                {tr("Share with phone", "Compartir desde el móvil", "Partager avec le téléphone")}
              </button>
            )}
          </div>
        </div>
      )}

      {(() => {
        const d = new Date(event.starts_at);
        const dateLabel = d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
        const hm = { hour: "2-digit", minute: "2-digit", hour12: false } as const;
        const time = event.time_tbd
          ? tr("Time", "Hora", "Heure")
          : `${d.toLocaleTimeString(undefined, hm)}–${matchEndsAt(d, event.duration_minutes).toLocaleTimeString(undefined, hm)} · ${matchDuration(event)} min`;
        const status =
          event.status === "cancelled"
            ? { cls: "bg-red-50 text-red-700", label: tr("Cancelled", "Cancelado", "Annulé") }
            : event.needs === 0
            ? { cls: "bg-[var(--ink)]/5 text-[var(--ink)]/80", label: tr("Full", "Completo", "Complet") }
            : { cls: "bg-[var(--grass)]/40 text-[var(--ink)]", label: tr(`${event.needs} spot${event.needs > 1 ? "s" : ""} left`, `Faltan ${event.needs}`, `${event.needs} place(s)`) };
        const booking = clubBookingLink(event);
        const iHost = !!me?.id && me.id === event.host_profile_id;
        // Clubs that book by WhatsApp: only the host books (WhatsApp sheet), so players don't double-book.
        // Booking is via Playtomic only for now (WhatsApp booking paused).
        const waClub = null as ReturnType<typeof clubWhatsappBooking>;
        const showWhatsappBooking = !!waClub && iHost && !event.court_booked && event.status !== "cancelled";
        const showBooking = !ptLink && !!booking && (!event.court_booked || booking.source === "host") && event.status !== "cancelled"
          && (!waClub || booking.source === "host");
        return (
          <section className="rounded-2xl border border-[var(--ink)]/16 bg-white overflow-hidden">
            <div className="px-4 pt-4 pb-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-[var(--ink)] capitalize">{dateLabel} · <span className="normal-case">{time}</span></div>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${status.cls}`}>{status.label}</span>
              </div>
              <h1 className="text-serif text-2xl leading-tight text-[var(--ink)] mt-1 truncate">{event.club_name}</h1>
              {(event.club_address || event.city) && (event.club_address ?? event.city) !== event.club_name && (
                <div className="text-xs text-[var(--ink)]/82 truncate">{event.club_address ?? event.city}</div>
              )}
              <div className="mt-2 text-[12px] text-[var(--ink)]/84">
                {event.is_class && (
                  <span className="mr-1.5 inline-flex items-center rounded-full border border-[var(--gold)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink)]">{tr("Class", "Clase", "Cours")}</span>
                )}
                {genderLabel} · {event.level_lo != null ? matchLevelLabel(event, tr) : label(event.level_min)} · {ptLink ? tr("On Playtomic", "En Playtomic", "Sur Playtomic") : event.court_booked ? tr("Court booked ✓", "Pista reservada ✓", "Pista réservée ✓") : tr("Court to book", "Falta pista", "Pista à réserver")}
                {event.free_court && (
                  <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--court-deep)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--court-deep)]">🎾 {tr("Free court", "Pista gratis", "Terrain gratuit")}</span>
                )}
              </div>
            </div>
            <div className="flex divide-x divide-[var(--ink)]/16 border-t border-[var(--ink)]/16 text-[13px]">
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (openInMaps(mapPlace)) e.preventDefault(); }} className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 text-[var(--ink)] hover:bg-[var(--ink)]/5">
                <MapPin className="w-3.5 h-3.5" /> {tr("Directions", "Cómo llegar", "Itinéraire")}
              </a>
              {(me?.iAmParticipant || iHost) && canAddToCalendar(event) && (
                <AddToCalendar
                  match={event}
                  trigger={(open) => (
                    <button type="button" onClick={open} className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 text-[var(--ink)] hover:bg-[var(--ink)]/5">
                      <Calendar className="w-3.5 h-3.5" /> {tr("Add to calendar", "Al calendario", "Au calendrier")}
                    </button>
                  )}
                />
              )}
              {showWhatsappBooking && (
                <ClubWhatsAppBooking
                  clubName={event.club_name}
                  startsAt={event.starts_at}
                  hostName={event.host?.first_name ?? null}
                  placement="match_page"
                  onConfirmed={onToggleBooked}
                  trigger={(open, label) => (
                    <button type="button" onClick={open} className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 text-[var(--ink)] hover:bg-[var(--ink)]/5">
                      <MessageCircle className="w-3.5 h-3.5" /> {label}
                    </button>
                  )}
                />
              )}
              {showBooking && booking && (
                <a
                  href={booking.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    window.__lovableEvents?.track?.("project.book_court_clicked", {
                      club: booking.club,
                      source: booking.source,
                      placement: "match_page",
                      court_booked: !!event.court_booked,
                    })
                  }
                  className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 text-[var(--ink)] hover:bg-[var(--ink)]/5">
                  {event.court_booked ? "Playtomic" : tr("Book court", "Reservar pista", "Réserver")} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {event.is_class && (
              <div className="border-t border-[var(--ink)]/16 px-4 py-2.5 text-[13px] text-[var(--ink)] leading-relaxed">
                {(() => {
                  const coach = (event.participants ?? []).find((x: any) => x.profiles?.is_coach);
                  return coach ? (
                    <>
                      <span className="text-serif italic">
                        {tr(`Coached by ${coach.profiles.first_name}`, `Clase con ${coach.profiles.first_name}`, `Cours avec ${coach.profiles.first_name}`)}
                      </span>
                      <span className="text-[var(--ink)]/76"> · </span>
                    </>
                  ) : null;
                })()}
                {tr(
                  `${event.class_students ?? 3} student${(event.class_students ?? 3) === 1 ? "" : "s"}`,
                  `${event.class_students ?? 3} alumno${(event.class_students ?? 3) === 1 ? "" : "s"}`,
                  `${event.class_students ?? 3} élève${(event.class_students ?? 3) === 1 ? "" : "s"}`,
                )}
                {event.class_fee && (
                  <>
                    <span className="text-[var(--ink)]/76"> · </span>
                    <span className="font-semibold">{event.class_fee}</span>{" "}
                    <span className="text-[var(--ink)]/82">{tr("per student, paid to the coach", "por alumno, se paga al profesor", "par élève, payé au coach")}</span>
                  </>
                )}
              </div>
            )}
            {event.note && (
              <p className="border-t border-[var(--ink)]/16 px-4 py-2.5 text-sm text-[var(--ink)] whitespace-pre-wrap">{event.note}</p>
            )}
            {event.is_private_court && me?.id !== event.host_profile_id && (
              <div className="border-t border-[var(--ink)]/16 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 leading-relaxed">
                ⚠️ {tr(
                  "Private residence: confirm with the host in chat before heading over and share your location with a friend.",
                  "Domicilio privado: confirma con el organizador por chat antes de ir y comparte tu ubicación con alguien de confianza.",
                  "Résidence privée : confirme avec l'hôte par chat avant d'y aller et partage ta position avec un proche.",
                )}
              </div>
            )}
          </section>
        );
      })()}

      {/* Host controls: Edit lives in the top bar (like Playtomic); booking + more stay here */}
      {me?.iAmHost && (
        <section aria-label={tr("Hosting", "Organización", "Organisation")} className="mt-4">
          <div className="mb-2 text-[10px] uppercase tracking-[0.25em] text-[var(--ink)]/82">
            {tr("You're hosting", "Organizas tú", "Tu organises")}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {event.status !== "cancelled" && ptLink ? (
              <button
                type="button"
                onClick={() => void onMarkFull()}
                disabled={event.needs === 0}
                className="h-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--ink)]/22 bg-white text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--ink)]/5 disabled:opacity-50"
              >
                <Check className="w-4 h-4" /> {event.needs === 0 ? tr("Full", "Completo", "Complet") : tr("Mark as full", "Marcar completo", "Marquer complet")}
              </button>
            ) : event.status !== "cancelled" ? (
              <>
                <button
                  type="button"
                  onClick={() => void onToggleBooked()}
                  aria-pressed={!!event.court_booked}
                  className={`h-11 inline-flex items-center justify-center gap-1.5 rounded-full border text-[13px] font-medium transition-colors ${event.court_booked ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]" : "border-[var(--ink)]/22 bg-white text-[var(--ink)] hover:bg-[var(--ink)]/5"}`}
                >
                  <Check className="w-4 h-4" /> {event.court_booked ? tr("Booked", "Reservada", "Réservée") : tr("Mark booked", "Marcar reservada", "Marquer réservé")}
                </button>
              </>
            ) : (
              <div className="h-11 inline-flex items-center justify-center text-[13px] text-[var(--ink)]/82">
                {event.is_class ? tr("Class cancelled", "Clase cancelada", "Cours annulé") : tr("Match cancelled", "Partido cancelado", "Match annulé")}
              </div>
            )}
            {/* One option, like Playtomic: Delete while nobody else has joined, Cancel (which notifies them) once someone has. */}
            {/* Ready-made daily games belong to everyone: the host just leaves and
                hosting passes on, so there is no cancel or delete. */}
            {event.auto_slot_id ? null : event.status !== "cancelled" && othersJoined ? (
              <button
                type="button"
                onClick={() => void onCancel()}
                className="h-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white text-[13px] font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <X className="w-4 h-4" /> {(event.is_class ? tr("Cancel class", "Cancelar clase", "Annuler le cours") : tr("Cancel match", "Cancelar partido", "Annuler le match"))}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onDelete()}
                className="h-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white text-[13px] font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> {event.status === "cancelled" ? (event.is_class ? tr("Remove class", "Quitar clase", "Retirer le cours") : tr("Remove match", "Quitar partido", "Retirer le match")) : (event.is_class ? tr("Delete class", "Eliminar clase", "Supprimer le cours") : tr("Delete match", "Eliminar partido", "Supprimer le match"))}
              </button>
            )}
          </div>
          {event.status !== "cancelled" && othersJoined && (
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              className="mt-2.5 inline-flex items-center gap-1 text-[12px] text-[var(--ink)]/78 underline underline-offset-2 hover:text-[var(--ink)]"
            >
              <UserPlus className="w-3.5 h-3.5" /> {tr("Pass hosting to another player", "Pasar la organización a otro jugador", "Transférer l'organisation à un autre joueur")}
            </button>
          )}
        </section>
      )}

      {/* Players */}
      <div className="mt-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="text-[10px] uppercase tracking-[0.25em] text-[var(--ink)]/82">{tr("Lineup", "Alineación", "Composition")}</div>
          <div className="flex-1 h-px bg-[var(--ink)]/10" />
          <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76">{event.filled}/{event.capacity ?? 4}</div>
        </div>
        {(() => { const chips: any[] = [
          ...[...(event.participants ?? [])]
            .sort((a: any, b: any) => (event.is_class ? Number(!!b.profiles?.is_coach) - Number(!!a.profiles?.is_coach) : 0))
            .map((p: any) => {
            const isMe = p.profile_id === me?.id;
            const isHost = p.profile_id === event.host_profile_id;
            return (
              <button
                key={p.profile_id}
                type="button"
                onClick={() => { if (isMe) onLeave(); }}
                disabled={!isMe}
                title={isMe ? (event.is_class ? tr("Tap to leave the class", "Pulsa para salir de la clase", "Appuie pour quitter le cours") : tr("Tap to leave the match", "Pulsa para salir del partido", "Appuie pour quitter le match")) : ""}
                className={`flex items-center gap-2 border rounded-full pl-1 pr-3 py-1 ${
                  isMe
                    ? "bg-[var(--ink)]/5 border-[var(--ink)]/25 hover:bg-[var(--ink)]/10 cursor-pointer"
                    : "bg-white border-[var(--ink)]/16 cursor-default"
                }`}
              >
                <div className={`w-7 h-7 rounded-full bg-[var(--paper-2)] overflow-hidden ${p.profiles?.is_coach ? "ring-2 ring-[var(--plum)] ring-offset-1" : ""}`}>
                  {p.profiles?.photo_url && (
                    <PlayerPhoto fallback={null} src={photoSrc(p.profiles.photo_url, 240)} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <span className="text-xs text-[var(--ink)]">
                  {p.profiles?.first_name}{isMe ? tr(" (you)", " (tú)", " (toi)") : ""}
                </span>
                {(() => {
                  const lvl = playerLevel(p.profiles?.level, p.profiles?.level_rating, tr);
                  return lvl ? (
                    <span className="text-[10px] tabular-nums text-[var(--ink)]/72">{lvl}</span>
                  ) : null;
                })()}
                {p.profiles?.is_coach && (
                  <span className="text-[9px] uppercase tracking-widest text-[var(--plum)]">{tr("coach", "profesor", "coach")}</span>
                )}
              </button>
            );
          }),
          ...(event.guests ?? []).map((g: any) => (
            <div
              key={g.id}
              className="flex items-center gap-2 bg-white border border-[var(--ink)]/16 rounded-full pl-1 pr-3 py-1"
              title={tr("Joined via invite link", "Se unió con el enlace", "A rejoint via le lien")}
            >
              <div className="w-7 h-7 rounded-full bg-[var(--paper-2)] grid place-items-center text-[10px] text-[var(--ink)]/82">
                {(g.display_name ?? "?").slice(0, 1).toUpperCase()}
              </div>
              <span className="text-xs text-[var(--ink)]">{g.display_name}</span>
              {levelRating(g.level) ? (
                <span className="text-[10px] tabular-nums text-[var(--ink)]/72">{levelRating(g.level)}</span>
              ) : null}
              <span className="text-[9px] uppercase tracking-widest text-[var(--ink)]/72">{tr("guest", "invitado", "invité")}</span>
              {g.phone ? (
                <a
                  href={`tel:${g.phone}`}
                  className="text-[10px] tabular-nums text-[var(--ink)]/80 underline decoration-dotted underline-offset-2"
                  title={tr("Visible to the host only", "Solo visible para el anfitrión", "Visible uniquement par l'hôte")}
                >
                  {g.phone}
                </a>
              ) : null}
            </div>
            )),
          ...Array.from({ length: event.extra_confirmed ?? 0 }).map((_, i) => (

            <div key={`x-${i}`} className="flex items-center gap-2 bg-[var(--paper-2)]/60 border border-dashed border-[var(--ink)]/16 rounded-full px-3 py-1.5">
              <span className="text-xs text-[var(--ink)]/82">{ptLink ? tr("Taken", "Ocupada", "Prise") : tr("+1 friend", "+1 amigo", "+1 ami")}</span>
            </div>
            )),
          ...Array.from({ length: event.needs }).map((_, i) => ptLink ? (
            <button
              key={`o-${i}`}
              type="button"
              onClick={() => { if (!me?.iAmHost) openPlaytomic("match_page_spot"); }}
              className="flex items-center gap-2 border border-dashed border-[var(--ink)]/30 rounded-full px-3 py-1.5 hover:bg-[var(--ink)]/5"
            >
              <span className="text-xs text-[var(--ink)]">{me?.iAmHost ? tr("Open spot", "Hueco libre", "Place ouverte") : tr("Join on Playtomic", "Unirme en Playtomic", "Rejoindre sur Playtomic")}</span>
            </button>
          ) : (
            <button
              key={`o-${i}`}
              type="button"
              onClick={() => { if (canJoin) onJoin(); }}
              disabled={!canJoin}
              title={canJoin ? tr("Tap to join this spot", "Pulsa para ocupar este hueco", "Appuie pour prendre cette place") : tr("This match doesn't match your profile", "Este partido no encaja con tu perfil", "Ce match ne correspond pas à ton profil")}
              className={`flex items-center gap-2 border border-dashed rounded-full px-3 py-1.5 ${
                canJoin
                  ? "border-[var(--ink)]/30 hover:bg-[var(--ink)]/5 cursor-pointer"
                  : "border-[var(--ink)]/20 opacity-60 cursor-not-allowed"
              }`}
            >
              <span className="text-xs text-[var(--ink)]">
                {event.is_class
                  ? canJoin ? tr("Join as student", "Unirme como alumno", "Rejoindre comme élève") : tr("Student place", "Plaza de alumno", "Place d'élève")
                  : canJoin ? tr("Join open spot", "Unirme al hueco", "Rejoindre la place") : tr("Open spot", "Hueco libre", "Place ouverte")}
              </span>
            </button>
            )),
        ];
          // Four-player matches read as two pairs facing each other.
          if (!event.is_class && (event.capacity ?? 4) === 4) {
            const team = (label: string, items: any[]) => (
              <div className="min-w-0">
                <div className="mb-1.5 text-center text-[9px] uppercase tracking-[0.25em] text-[var(--ink)]/72">{label}</div>
                <div className="flex flex-col items-stretch gap-1.5 [&>*]:justify-start">{items}</div>
              </div>
            );
            return (
              <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
                {team(tr("Team A", "Equipo A", "Équipe A"), chips.slice(0, 2))}
                <span className="mt-7 text-serif italic text-[13px] text-[var(--ink)]/35">vs</span>
                {team(tr("Team B", "Equipo B", "Équipe B"), chips.slice(2, 4))}
              </div>
            );
          }
          return <div className="flex flex-wrap gap-2">{chips}</div>;
        })()}
      </div>

      {/* Invitee response */}
      {!ptLink && me?.myInvite && me.myInvite.status === "pending" && !me.iAmParticipant && event.status === "open" && (
        <div className="mt-4 rounded-xl border border-[var(--ink)]/25 bg-[var(--ink)]/5 p-3">
          <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]">{tr("You're invited", "Estás invitado", "Tu es invité·e")}</div>
          <p className="mt-1 text-sm text-[var(--ink)]/88">
            {tr(`${event.host?.first_name ?? "The host"} invited you to this match.`, `${event.host?.first_name ?? "El anfitrión"} te ha invitado a este partido.`)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={async () => {
                try {
                  await respondInvite({ data: { inviteId: me!.myInvite!.id, accept: true } });
                  toast.success(tr("You're in! See you on court 🎾", "¡Estás dentro! Nos vemos en la pista 🎾", "Tu es inscrit·e ! À bientôt sur la pista 🎾"));
                  qc.invalidateQueries({ queryKey: ["event", eventId] });
                } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); }
              }}
              className="rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[var(--paper)]"
            >
              {tr("I'm in", "Voy", "Je suis partant·e")}
            </button>
            <button
              onClick={async () => {
                try {
                  await respondInvite({ data: { inviteId: me!.myInvite!.id, accept: false } });
                  toast(tr("No worries, thanks for letting the host know", "Sin problema, gracias por avisar", "Pas de souci, merci d'avoir prévenu l'hôte"));
                  qc.invalidateQueries({ queryKey: ["event", eventId] });
                } catch (e) { toast.error(e instanceof Error ? e.message : "Error"); }
              }}
              className="rounded-full border border-[var(--ink)]/20 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[var(--ink)]/88"
            >
              {tr("I can't this time", "No puedo esta vez", "Je ne peux pas cette fois")}
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 space-y-2">
        {ptLink && !me?.iAmHost && event.status !== "cancelled" && (
          <>
            <button
              type="button"
              onClick={() => openPlaytomic("match_page")}
              className="w-full py-3.5 rounded-full bg-[var(--ink)] text-[var(--paper)] text-xs uppercase tracking-[0.22em] font-semibold shadow-[0_10px_24px_-14px_rgba(15,62,46,0.6)] active:scale-[0.99] transition-transform inline-flex items-center justify-center gap-2"
            >
              {event.needs > 0 ? tr("Join on Playtomic", "Unirme en Playtomic", "Rejoindre sur Playtomic") : tr("View on Playtomic", "Ver en Playtomic", "Voir sur Playtomic")}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <p className="text-[11px] text-[var(--ink)]/76 text-center">
              {tr("Availability may have changed. Check and join on Playtomic.", "Las plazas pueden haber cambiado. Compruébalo y únete en Playtomic.", "Les places ont pu changer. Vérifie et rejoins sur Playtomic.")}
            </p>
          </>
        )}
        {canJoin && (
          <button
            onClick={onJoin}
            className="w-full py-3.5 rounded-full bg-[var(--ink)] text-[var(--paper)] text-xs uppercase tracking-[0.22em] font-semibold shadow-[0_10px_24px_-14px_rgba(15,62,46,0.6)] active:scale-[0.99] transition-transform"
          >
            {event.is_class
              ? event.class_fee
                ? tr(`Join this class · ${event.class_fee}`, `Unirme a la clase · ${event.class_fee}`, `Rejoindre ce cours · ${event.class_fee}`)
                : tr("Join this class", "Unirme a la clase", "Rejoindre ce cours")
              : me?.iAmHost
                ? tr("Play in this match", "Jugar en este partido", "Jouer dans ce match")
                : tr("Join this match", "Unirme al partido", "Rejoindre ce match")}
          </button>
        )}
        {!ptLink && me?.iAmParticipant && (!me?.iAmHost || (event.participants ?? []).some((p: any) => p.profile_id === me?.id)) && event.status !== "cancelled" && (
          <button
            type="button"
            onClick={onLeave}
            className="w-full py-3 rounded-full border border-[var(--clay)]/45 bg-white text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--clay)] hover:bg-[var(--clay)]/5 active:scale-[0.99] transition inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            {me?.iAmHost && !event.auto_slot_id
              ? tr("Leave line-up (stay organiser)", "Salir de la alineación (sigues organizando)", "Quitter la composition (rester organisateur)")
              : (event.is_class ? tr("Leave class", "Salir de la clase", "Quitter le cours") : tr("Leave match", "Salir del partido", "Quitter le match"))}
          </button>
        )}
        {me?.iAmParticipant && event.status !== "cancelled" && (
          <div className={`grid gap-2 ${!ptLink && event.status === "open" && event.needs > 0 ? "grid-cols-2" : "grid-cols-1"}`}>
            <button
              type="button"
              onClick={() => void openWhatsAppShare(`${shareText}\n${shareUrl}`)}
              className="h-11 rounded-xl bg-[var(--ink)] text-[var(--paper)] text-[13px] font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
            >
              <Share2 className="w-4 h-4" /> {tr("Share on WhatsApp", "Compartir en WhatsApp", "Partager sur WhatsApp")}
            </button>
            {!ptLink && event.status === "open" && event.needs > 0 && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="h-11 rounded-xl border border-[var(--ink)]/22 bg-white text-[var(--ink)] text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--ink)]/5"
              >
                <UserPlus className="w-4 h-4" /> {tr("Invite players", "Invitar jugadores", "Inviter")}
              </button>
            )}
          </div>
        )}
        {!ptLink && !canJoin && !me?.iAmParticipant && event.status === "open" && event.needs > 0 && !me?.myInvite && (
          <p className="text-[11px] text-[var(--ink)]/76 text-center italic pt-1">
            {tr("This match doesn't match your profile settings.", "Este partido no encaja con tu perfil.", "Ce match ne correspond pas aux réglages de ton profil.")}
          </p>
        )}

      </div>

      {/* Invite panel */}
      {inviteOpen && (
        <InvitePanel
          eventId={eventId}
          onClose={() => setInviteOpen(false)}
          listConns={listConns}
          invitePeople={invitePeople}
          createLink={createInviteLink}
          shorten={shorten}
          revokeInvite={revokeInvite}
          invites={event.invites ?? []}
          viewerId={me?.id ?? ""}
          viewerIsHost={!!me?.iAmHost}
          tr={tr}
        />
      )}

      {transferOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4" onClick={() => setTransferOpen(false)}>
          <div className="w-full max-w-md bg-[var(--paper)] rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--ink)]">{tr("Pass hosting to…", "Pasar la organización a…", "Transférer l'organisation à…")}</h3>
              <button onClick={() => setTransferOpen(false)} className="text-[var(--ink)]/76 hover:text-[var(--ink)]"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[11px] text-[var(--ink)]/82 mb-3">
              {tr("You'll stay in the match as a regular player.", "Seguirás en el partido como jugador.", "Tu resteras dans le match comme joueur.")}
            </p>
            <div className="space-y-2">
              {(event.participants ?? []).map((p: any) => {
                const prof = p.profiles;
                if (!prof) return null;
                return (
                  <button
                    key={prof.id}
                    onClick={() => onTransferHost(prof.id, prof.first_name ?? "")}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--ink)]/5 transition-colors text-left"
                  >
                    {prof.photo_url ? (
                      <PlayerPhoto fallback={<div className="w-10 h-10 rounded-full bg-[var(--ink)]/10" />} src={photoSrc(prof.photo_url, 240)} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[var(--ink)]/10" />
                    )}
                    <div className="text-sm text-[var(--ink)]">{prof.first_name}</div>
                  </button>
                );
              })}
              {(event.participants?.length ?? 0) === 0 && (
                <p className="text-xs text-[var(--ink)]/76 italic">{tr("No joined players yet.", "Aún no hay jugadores.", "Pas encore de joueurs.")}</p>
              )}
            </div>
          </div>
        </div>
      )}



      {/* Chat, auto-opens for participants once at least 2 players joined */}
      {me?.iAmParticipant && (

        <div id="event-chat" className="mt-6 scroll-mt-6">
          <div className="text-xs uppercase tracking-widest text-[var(--ink)]/82 mb-2">{tr("Group chat", "Chat del grupo", "Chat de groupe")}</div>
          <div
            ref={scrollRef}
            className="h-72 w-full max-w-full overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-[var(--ink)]/16 bg-white p-3 space-y-3"
          >
            {msgsQ.data?.messages.length === 0 && (
              <div className="text-center text-xs text-[var(--ink)]/76 py-8">{tr("No messages yet. Say hi!", "Aún no hay mensajes. ¡Saluda!", "Pas encore de messages. Dis bonjour !")}</div>
            )}
            {msgsQ.data?.messages.map((m: any) => {
              const mine = !!m.sender_profile_id && m.sender_profile_id === me?.id;
              const readers: ChatReader[] = msgsQ.data?.readers ?? [];
              const time = new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              const canModerate = !mine && (me?.iAmHost || isAdmin === true);
              const isEditing = editingId === m.id;
              const authorName = m.sender?.first_name ?? m.guest?.display_name ?? tr("Guest", "Invitado", "Invité");
              return (
                <div key={m.id} className={`group flex w-full ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`flex min-w-0 flex-col ${mine ? "items-end" : "items-start"}`}>
                    <HoldMenu
                      disabled={isEditing}
                      copyText={m.body} copyLabel={tr("Copy", "Copiar", "Copier")} copiedLabel={tr("Copied", "Copiado", "Copié")}
                      align={mine ? "end" : "start"}
                      hint={mine
                        ? tr("Press and hold to edit or delete", "Mantén pulsado para editar o borrar", "Appui long pour modifier ou supprimer")
                        : tr("Press and hold to delete", "Mantén pulsado para borrar", "Appui long pour supprimer")}
                      items={mine
                        ? [
                            { label: tr("Edit", "Editar", "Modifier"), icon: <Pencil className="h-4 w-4" />, onSelect: () => { setEditingId(m.id); setEditingText(m.body); } },
                            { label: tr("Delete", "Borrar", "Supprimer"), icon: <Trash2 className="h-4 w-4" />, destructive: true, onSelect: () => onDeleteMessage(m.id) },
                          ]
                        : canModerate ? [
                            { label: tr("Delete message", "Borrar mensaje", "Supprimer le message"), icon: <Trash2 className="h-4 w-4" />, destructive: true, onSelect: () => onDeleteMessage(m.id) },
                          ] : []}
                      className={`${mine ? "max-w-[min(100%,18rem)]" : "max-w-[min(100%,19rem)]"} min-w-0 rounded-2xl px-3 py-2 text-base ${
                      mine
                        ? "bg-[var(--grass)]/30 text-[var(--ink)]"
                        : "bg-[var(--paper-2)] border border-[var(--ink)]/16 text-[var(--ink)]"
                    }`}
                    >
                      {!mine && !isEditing && (
                        <div className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76 mb-0.5">
                          {authorName}
                        </div>
                      )}

                      {isEditing ? (
                        <form
                          onSubmit={(e) => { e.preventDefault(); void onSaveMessage(); }}
                          className="flex w-[min(16rem,72vw)] max-w-full flex-col gap-2"
                        >
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full resize-none rounded-md bg-[var(--paper-2)]/70 p-2 text-base text-[var(--ink)] outline-none ring-1 ring-[var(--ink)]/15 focus:ring-[var(--ink)]/40"
                            rows={2}
                            autoFocus
                          />
                          <div className="flex justify-end gap-1">
                            <button type="button" onClick={() => { setEditingId(null); setEditingText(""); }} className="grid h-8 w-8 place-items-center rounded-full hover:bg-[var(--ink)]/5" aria-label="Cancel">
                              <X className="h-4 w-4" />
                            </button>
                            <button type="submit" className="grid h-8 w-8 place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)]" aria-label="Save">
                              <Check className="h-4 w-4" />
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="whitespace-pre-wrap break-words">
                          <MessageText body={m.body} />
                          {m.edited_at && <span className="ml-1.5 text-[10px] text-[var(--ink)]/76">{tr("(edited)", "(editado)", "(modifié)")}</span>}
                          <span className="float-right ml-3 mt-[0.55em] translate-y-[2px] text-[11px] leading-none text-[var(--ink)]/60 tabular-nums">
                            {time}
                            {mine && <SeenTick seen={seenByEveryone(m.created_at, readers)} className="ml-1" />}
                          </span>
                        </div>
                      )}
                    </HoldMenu>

                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] gap-2 mt-2 overflow-hidden">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void onSend();
                }
              }}
              placeholder={tr("Message the group…", "Escribe al grupo…", "Écris au groupe…")}
              rows={1}
              enterKeyHint="send"
              className="min-h-10 min-w-0 resize-none overflow-hidden bg-white border border-[var(--ink)]/22 rounded-full px-4 py-2 text-base leading-6 text-[var(--ink)] placeholder:text-[var(--ink)]/55 outline-none focus:ring-1 focus:ring-[var(--ink)]/40"
            />
            <button
              type="button"
              onClick={onSend}
              className="w-10 h-10 shrink-0 rounded-full bg-[var(--ink)] text-[var(--paper)] flex items-center justify-center"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type InvitePanelProps = {
  eventId: string;
  onClose: () => void;
  listConns: (a: { data: { eventId: string; search?: string } }) => Promise<{ people: Array<{ id: string; first_name: string | null; photo_url: string | null; level: string | null; level_rating: number | null; gender: string | null; invited: boolean; joined: boolean }> }>;
  invitePeople: (a: { data: { eventId: string; profileIds: string[] } }) => Promise<{ invited: number }>;
  createLink: (a: { data: { eventId: string } }) => Promise<{ token: string; id: string }>;
  shorten: (a: { data: { targetUrl: string } }) => Promise<{ code: string; shortUrl: string }>;
  revokeInvite: (a: { data: { inviteId: string } }) => Promise<{ ok: boolean }>;
  invites: Array<{ id: string; inviter_profile_id: string; invitee_profile_id: string | null; token: string | null; status: string; invitee?: { first_name?: string | null } | null }>;
  viewerId: string;
  viewerIsHost: boolean;
  tr: (en: string, es: string, fr?: string) => string;
};

function InvitePanel({ eventId, onClose, listConns, invitePeople, createLink, shorten, revokeInvite, invites, viewerId, viewerIsHost, tr }: InvitePanelProps) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [search]);
  const connsQ = useQuery({
    queryKey: ["invitable", eventId, debouncedSearch],
    queryFn: () => listConns({ data: { eventId, search: debouncedSearch } }),
    placeholderData: (previous) => previous,
  });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const [shortLinkUrl, setShortLinkUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const sendInvites = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const r = await invitePeople({ data: { eventId, profileIds: Array.from(selected) } });
      toast.success(tr(`Sent ${r.invited} invite${r.invited === 1 ? "" : "s"}`, `Enviadas ${r.invited} invitaciones`));
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      qc.invalidateQueries({ queryKey: ["invitable", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  const makeLink = async () => {
    setBusy(true);
    try {
      const r = await createLink({ data: { eventId } });
      const longUrl = `${shareOrigin()}/m/${eventId}?i=${r.token}`;
      setLinkUrl(longUrl);
      try {
        const s = await shorten({ data: { targetUrl: longUrl } });
        setShortLinkUrl(`${shareOrigin()}${s.shortUrl}`);
      } catch {
        setShortLinkUrl(longUrl);
      }
      qc.invalidateQueries({ queryKey: ["event", eventId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  };

  const displayLink = shortLinkUrl || linkUrl;
  const whatsappText = displayLink
    ? tr(`You're invited to my padel match, tap to join: ${displayLink}`, `Estás invitado a mi partido de pádel, toca para unirte: ${displayLink}`)
    : null;

  const copyLink = async () => {
    if (!displayLink) return;
    try {
      await navigator.clipboard.writeText(displayLink);
      toast.success(tr("Link copied", "Enlace copiado", "Lien copié"));
    } catch {
      toast.error(tr("Could not copy the link", "No se pudo copiar el enlace", "Impossible de copier le lien"));
    }
  };

  const people = connsQ.data?.people ?? [];
  const directInvites = invites.filter((i) => i.invitee_profile_id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--ink)]/50 backdrop-blur-sm px-0 sm:px-4 pb-0 sm:pb-4 pt-10 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-lg max-h-[min(92dvh,100%)] sm:max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--ink)]/16 bg-[var(--paper)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-5 pt-5 pb-4 border-b border-[var(--ink)]/14 bg-[var(--paper-2)]">
          <div className="mx-auto sm:hidden mb-3 h-1 w-10 rounded-full bg-[var(--ink)]/15" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/76">
                {tr("Match", "Partido", "Match")}
              </div>
              <h2 className="mt-1 font-serif text-2xl leading-tight text-[var(--ink)]">
                {tr("Invite players", "Invitar jugadores", "Inviter des joueurs")}
              </h2>
              <p className="mt-1.5 text-xs text-[var(--ink)]/82 leading-relaxed max-w-sm">
                {tr("First come, first served. Anyone can still join.", "Por orden de llegada: cualquiera puede unirse.", "Premier arrivé, premier servi : tout le monde peut rejoindre.")}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label={tr("Close", "Cerrar", "Fermer")}
              className="shrink-0 h-9 w-9 grid place-items-center rounded-full border border-[var(--ink)]/22 bg-[var(--paper)] text-[var(--ink)]/80 hover:bg-[var(--ink)]/5 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 space-y-6">
          {/* Community players and existing connections */}
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/82">
                {tr("Players you can invite", "Jugadores a los que invitar", "Joueurs à inviter")}
              </h3>
              {selected.size > 0 && (
                <span className="text-[11px] uppercase tracking-widest text-[var(--ink)]/82">
                  {selected.size} {tr("selected", "seleccionados", "sélectionnés")}
                </span>
              )}
            </div>

            <label className="sr-only" htmlFor="invite-player-search">{tr("Search players by name", "Buscar jugadores por nombre", "Rechercher un joueur")}</label>
            <input
              id="invite-player-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr("Search by name", "Buscar por nombre", "Rechercher par nom")}
              autoComplete="off"
              className="mb-3 w-full rounded-full border border-[var(--ink)]/22 bg-white px-4 py-3 text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink)]/55 focus:border-[var(--ink)]/45"
            />
            <p className="mb-3 text-[11px] leading-relaxed text-[var(--ink)]/76">
              {tr("Players in this community and your recent teammates.", "Jugadores de esta comunidad y tus compañeros recientes.", "Joueurs de cette communauté et tes partenaires récents.")}
            </p>

            {connsQ.isLoading && (
              <div className="text-xs text-[var(--ink)]/76">{tr("Loading…", "Cargando…", "Chargement…")}</div>
            )}
            {!connsQ.isLoading && people.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[var(--ink)]/22 bg-[var(--paper-2)]/60 px-4 py-6 text-center">
                <p className="text-xs text-[var(--ink)]/82 leading-relaxed">
                  {debouncedSearch
                    ? tr("No players match that name.", "Ningún jugador coincide con ese nombre.", "Aucun joueur ne correspond à ce nom.")
                    : tr(
                        "No players to invite here yet. Share the invite link below on WhatsApp.",
                        "Aún no hay jugadores para invitar aquí. Comparte el enlace de abajo por WhatsApp.",
                        "Pas encore de joueurs à inviter ici. Partage le lien ci-dessous sur WhatsApp.",
                      )}
                </p>
              </div>
            )}

            {people.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {people.map((p) => {
                  const sel = selected.has(p.id);
                  const disabled = p.invited || p.joined;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggle(p.id)}
                      className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition ${
                        disabled
                          ? "border-[var(--ink)]/16 bg-[var(--paper-2)]/50 opacity-60 cursor-not-allowed"
                          : sel
                          ? "border-[var(--ink)] bg-[var(--ink)]/5 shadow-sm"
                          : "border-[var(--ink)]/18 bg-white hover:border-[var(--ink)]/30 hover:-translate-y-0.5"
                      }`}
                    >
                      {sel && !disabled && (
                        <span className="absolute top-1.5 right-1.5 h-5 w-5 grid place-items-center rounded-full bg-[var(--ink)] text-[var(--paper)]">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                      <div className="h-14 w-14 overflow-hidden rounded-full bg-[var(--paper-2)] ring-1 ring-[var(--ink)]/8">
                        {p.photo_url ? (
                          <PlayerPhoto fallback={null} src={photoSrc(p.photo_url, 240)} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full grid place-items-center text-[var(--ink)]/30 text-sm font-serif">
                            {(p.first_name ?? "?").charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="w-full truncate text-xs font-medium text-[var(--ink)]">
                        {p.first_name ?? "·"}
                      </div>
                      <div className="text-[9px] uppercase tracking-widest text-[var(--ink)]/76 -mt-1">
                        {p.joined
                          ? tr("Joined", "Unido", "Inscrit")
                          : p.invited
                          ? tr("Invited", "Invitado", "Invité")
                          : playerLevel(p.level, p.level_rating, tr)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Invite link */}
          <section className="border-t border-[var(--ink)]/14 pt-5">
            <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/82 mb-3">
              {tr("Share an invite link", "Compartir enlace", "Partager un lien")}
            </h3>
            {!linkUrl ? (
              <button
                onClick={makeLink}
                disabled={busy}
                className="w-full rounded-full border border-[var(--ink)]/25 bg-white py-3 text-xs font-semibold uppercase tracking-widest text-[var(--ink)] hover:bg-[var(--ink)]/5 transition disabled:opacity-50"
              >
                {tr("Create invite link", "Crear enlace", "Créer un lien")}
              </button>
            ) : (
              <div className="space-y-2.5">
                <input
                  readOnly
                  value={displayLink || ""}
                  disabled={busy && !shortLinkUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-[var(--ink)]/22 bg-white px-4 py-2.5 text-xs text-[var(--ink)]/88 outline-none focus:border-[var(--ink)]/40 disabled:opacity-60"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { if (whatsappText) void openWhatsAppShare(whatsappText); }}
                    className="rounded-full bg-[var(--ink)] px-4 py-3 text-center text-xs font-semibold uppercase tracking-widest text-[var(--paper)] hover:brightness-110 transition"
                  >
                    {tr("WhatsApp", "WhatsApp", "WhatsApp")}
                  </button>
                  <button
                    onClick={copyLink}
                    className="rounded-full border border-[var(--ink)]/25 bg-white px-4 py-3 text-xs font-semibold uppercase tracking-widest text-[var(--ink)] hover:bg-[var(--ink)]/5 transition"
                  >
                    {tr("Copy link", "Copiar", "Copier")}
                  </button>
                </div>
                <p className="text-[10px] text-[var(--ink)]/76 leading-relaxed">
                  {tr(
                    "Anyone who opens this link and signs in gets priority to join.",
                    "Cualquiera que abra este enlace e inicie sesión tendrá prioridad.",
                    "Toute personne qui ouvre ce lien et se connecte est prioritaire.",
                  )}
                </p>
              </div>
            )}
          </section>

          {/* Existing invites */}
          {directInvites.length > 0 && (
            <section className="border-t border-[var(--ink)]/14 pt-5">
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--ink)]/82 mb-3">
                {tr("Invites sent", "Invitaciones enviadas", "Invitations envoyées")}
              </h3>
              <ul className="space-y-1.5">
                {directInvites.map((inv) => (
                  <li
                    key={inv.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--ink)]/14 bg-white px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm text-[var(--ink)] truncate">
                        {inv.invitee?.first_name ?? "·"}
                      </span>
                      <span
                        className={`text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full ${
                          inv.status === "accepted"
                            ? "bg-[var(--ink)]/10 text-[var(--ink)]"
                            : inv.status === "declined"
                            ? "bg-[var(--ink)]/5 text-[var(--ink)]/76"
                            : "bg-[var(--paper-2)] text-[var(--ink)]/82"
                        }`}
                      >
                        {inv.status === "accepted"
                          ? tr("Accepted", "Aceptada", "Accepté")
                          : inv.status === "declined"
                          ? tr("Declined", "Rechazada", "Refusé")
                          : tr("Pending", "Pendiente", "En attente")}
                      </span>
                    </div>
                    {inv.status === "pending" && (viewerIsHost || inv.inviter_profile_id === viewerId) && (
                      <button
                        onClick={async () => {
                          await revokeInvite({ data: { inviteId: inv.id } });
                          qc.invalidateQueries({ queryKey: ["event", eventId] });
                          qc.invalidateQueries({ queryKey: ["invitable", eventId] });
                        }}
                        className="text-[10px] uppercase tracking-widest text-[var(--ink)]/76 hover:text-red-500 transition"
                      >
                        {tr("Cancel", "Cancelar", "Annuler")}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Sticky footer send button */}
        {/* Always visible, so it is clear where selected players get sent from. */}
        {people.length > 0 && (
          <div className="shrink-0 border-t border-[var(--ink)]/16 bg-[var(--paper)] px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <button
              onClick={sendInvites}
              disabled={busy || selected.size === 0}
              className="w-full rounded-full bg-[var(--ink)] py-3.5 text-xs font-semibold uppercase tracking-widest text-[var(--paper)] hover:brightness-110 transition disabled:opacity-45"
            >
              {selected.size === 0
                ? tr("Select players to invite", "Elige jugadores para invitar", "Choisis des joueurs à inviter")
                : tr(
                    `Send ${selected.size} invitation${selected.size === 1 ? "" : "s"}`,
                    `Enviar ${selected.size} invitación${selected.size === 1 ? "" : "es"}`,
                    `Envoyer ${selected.size} invitation${selected.size === 1 ? "" : "s"}`,
                  )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
