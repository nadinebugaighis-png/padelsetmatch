import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useTr } from "@/lib/i18n";
import { saveLeagueContact, saveWebLeagueVote } from "@/lib/league-poll.functions";
import { invitationOffered, leagueChoices, leagueChoiceHint, leagueChoiceLabel, normalizeWhatsapp, parseWebVote, type LeagueChoice, type WebVote } from "@/lib/league-poll";

const KEY = "padelmatch:league-web-vote:v1";

function remember(v: WebVote) { try { window.localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private browsing: kept for this visit only */ } }
function recall(): WebVote {
  let saved: WebVote | null = null;
  try { saved = parseWebVote(window.localStorage.getItem(KEY)); } catch { /* storage blocked */ }
  if (saved) return saved;
  const fresh: WebVote = { token: crypto.randomUUID(), choice: null, contact: false };
  remember(fresh);
  return fresh;
}

/** One-tap voting on the public league page, then an optional invitation request. No account needed. */
export function LeagueWebVote({ onChoice }: { onChoice: (choice: LeagueChoice) => void }) {
  const tr = useTr();
  const qc = useQueryClient();
  const sendVote = useServerFn(saveWebLeagueVote);
  const sendContact = useServerFn(saveLeagueContact);
  const [state, setState] = useState<WebVote>({ token: "", choice: null, contact: false });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [trap, setTrap] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    const saved = recall();
    setState(saved);
    if (saved.choice) onChoice(saved.choice);
    // Read once on arrival; onChoice is a stable setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vote = useMutation({
    mutationFn: (choice: LeagueChoice) => sendVote({ data: { token: state.token, choice } }),
    onSuccess: (res) => {
      const next = { ...state, choice: res.choice };
      remember(next); setState(next); onChoice(res.choice);
      qc.setQueryData(["league-poll-shares"], res.shares);
    },
  });
  const contact = useMutation({
    mutationFn: () => sendContact({ data: { token: state.token, firstName: name.trim(), whatsapp: phone, trap } }),
    onSuccess: () => { const next = { ...state, contact: true }; remember(next); setState(next); },
  });

  if (!state.choice) {
    return <section className="mt-7 text-left" aria-labelledby="league-web-vote-title">
      <h2 id="league-web-vote-title" className="text-center text-serif text-2xl">{tr("How would you play?", "¿Cómo jugarías?", "Comment jouerais-tu ?")}</h2>
      <div className="mt-4 grid gap-2.5">
        {leagueChoices.map((choice) => {
          const hint = leagueChoiceHint(choice, tr);
          return <button key={choice} type="button" disabled={!state.token || vote.isPending} onClick={() => vote.mutate(choice)}
            className="min-h-14 rounded-xl border border-ink/25 bg-white px-4 py-3 text-left transition hover:bg-[var(--club-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
            <span className="block text-[15px] font-medium">{leagueChoiceLabel(choice, tr)}</span>
            {hint && <span className="mt-0.5 block text-xs text-ink/75">{hint}</span>}
          </button>;
        })}
      </div>
      <p role="status" className="mt-4 text-center text-xs text-ink/75">
        {vote.isPending ? tr("Saving…", "Guardando…", "Enregistrement…") : tr("One tap. No sign-up, no commitment.", "Un toque. Sin registro, sin compromiso.", "Un geste. Sans inscription, sans engagement.")}
      </p>
      {vote.isError && <p role="alert" className="mt-3 text-center text-sm">{tr("Vote not saved. Please try again.", "No se ha guardado. Inténtalo de nuevo.", "Vote non enregistré. Réessaie.")}</p>}
    </section>;
  }

  return <section className="mt-7" aria-live="polite">
    <p className="text-serif text-2xl">{tr("Thank you. Your vote is saved.", "Gracias. Tu voto está guardado.", "Merci. Ton vote est enregistré.")}</p>
    {state.contact ? (
      <p role="status" className="mt-4 text-[15px] leading-relaxed">{tr("You are on the invitation list. We will write to you on WhatsApp once dates and courts are confirmed.", "Estás en la lista de invitación. Te escribiremos por WhatsApp cuando se confirmen fechas y pistas.", "Tu es sur la liste d’invitation. Nous t’écrirons sur WhatsApp une fois les dates et les terrains confirmés.")}</p>
    ) : invitationOffered(state) ? (
      <form noValidate className="mt-6 rounded-xl border border-ink/15 bg-white px-5 py-5 text-left shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (contact.isPending) return;
          if (!name.trim()) { setFieldError(tr("Please add your first name.", "Añade tu nombre.", "Ajoute ton prénom.")); return; }
          if (!normalizeWhatsapp(phone)) { setFieldError(tr("Please check the WhatsApp number.", "Revisa el número de WhatsApp.", "Vérifie le numéro WhatsApp.")); return; }
          setFieldError(null); contact.mutate();
        }}>
        <h2 className="text-serif text-xl leading-snug">{tr("Would you like an invitation when dates and courts are confirmed?", "¿Quieres una invitación cuando se confirmen fechas y pistas?", "Souhaites-tu une invitation une fois les dates et les terrains confirmés ?")}</h2>
        <label htmlFor="league-contact-name" className="mt-5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/75">{tr("First name", "Nombre", "Prénom")}</label>
        <input id="league-contact-name" value={name} onChange={(e) => { setName(e.target.value); setFieldError(null); }} maxLength={60} autoComplete="given-name" autoCapitalize="words"
          className="mt-1.5 h-12 w-full rounded-lg border border-ink/25 bg-white px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2" />
        <label htmlFor="league-contact-whatsapp" className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/75">WhatsApp</label>
        <input id="league-contact-whatsapp" value={phone} onChange={(e) => { setPhone(e.target.value); setFieldError(null); }} maxLength={30} type="tel" inputMode="tel" autoComplete="tel" placeholder="+34 600 000 000"
          className="mt-1.5 h-12 w-full rounded-lg border border-ink/25 bg-white px-3 text-base text-ink placeholder:text-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2" />
        <div className="hidden" aria-hidden="true">
          <label htmlFor="league-contact-company">Company</label>
          <input id="league-contact-company" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </div>
        {(fieldError || contact.isError) && <p role="alert" className="mt-3 text-sm">{fieldError ?? tr("Not saved. Please try again.", "No se ha guardado. Inténtalo de nuevo.", "Non enregistré. Réessaie.")}</p>}
        <button type="submit" disabled={contact.isPending} className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-ink text-[12px] font-semibold uppercase tracking-[0.18em] text-paper focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
          {contact.isPending ? tr("Saving…", "Guardando…", "Enregistrement…") : tr("Send me the invitation", "Enviadme la invitación", "Envoyez-moi l’invitation")}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-ink/75">
          {tr("Optional. Used only to contact you about this league.", "Opcional. Solo para contactarte sobre esta liga.", "Facultatif. Uniquement pour te contacter au sujet de cette ligue.")}{" "}
          <Link to="/privacy" className="underline">{tr("Privacy", "Privacidad", "Confidentialité")}</Link>
        </p>
      </form>
    ) : null}
  </section>;
}
