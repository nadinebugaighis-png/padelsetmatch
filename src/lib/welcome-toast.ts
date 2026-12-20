import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { hasSeen, markSeen } from "@/lib/seen-once";

const KEY = "welcome-toast-v1";
let running = false;

/** The "Welcome, player #N" notice: shown once per account, whichever signup screen reaches it first. */
export async function welcomeOnce(tr: (en: string, es: string, fr: string) => string): Promise<void> {
  if (running) return;
  running = true;
  try {
    if (await hasSeen(KEY)) return;
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return;
    await markSeen(KEY);
    let ordinal: number | null = null;
    try {
      const { data: n } = await supabase.rpc("get_signup_ordinal", { _user_id: uid });
      if (typeof n === "number" && n > 0) ordinal = n;
    } catch { /* non-blocking */ }
    toast.success(
      ordinal
        ? tr(`Welcome, player #${ordinal}! 🎾`, `¡Bienvenido, jugador #${ordinal}! 🎾`, `Bienvenue, joueur n°${ordinal} ! 🎾`)
        : tr("Welcome aboard! 🎾", "¡Bienvenido a la pista! 🎾", "Bienvenue sur le court ! 🎾"),
      {
        description: tr(
          "Hope you love it. Share with a padel friend or two, it plays better with more of us on the court.",
          "Esperamos que te encante. Compártela con uno o dos amigos del pádel, funciona mejor entre más seamos en la pista.",
          "On espère que ça te plaira. Partage-la avec un ou deux copains de padel, c'est mieux quand on est plus nombreux sur le court.",
        ),
        duration: 8000,
      },
    );
  } finally {
    running = false;
  }
}
