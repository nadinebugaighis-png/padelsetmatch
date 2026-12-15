// Turns technical failures into calm wording before they reach a player.
// Messages the app wrote itself ("This match is full") pass through unchanged.
export type NoticeLang = "en" | "es" | "fr";

const COPY = {
  offline: {
    en: "No connection. Check your signal and try again.",
    es: "Sin conexión. Revisa tu cobertura e inténtalo de nuevo.",
    fr: "Pas de connexion. Vérifie ton réseau et réessaie.",
  },
  session: {
    en: "Your session has ended. Please sign in again.",
    es: "Tu sesión ha terminado. Inicia sesión de nuevo.",
    fr: "Ta session est terminée. Reconnecte-toi.",
  },
  denied: {
    en: "You can't do that here.",
    es: "No puedes hacer eso aquí.",
    fr: "Tu ne peux pas faire cela ici.",
  },
  duplicate: {
    en: "That's already saved.",
    es: "Eso ya está guardado.",
    fr: "C'est déjà enregistré.",
  },
  generic: {
    en: "Something went wrong. Please try again.",
    es: "Algo ha fallado. Inténtalo de nuevo.",
    fr: "Une erreur est survenue. Réessaie.",
  },
} as const;

const RULES: Array<[RegExp, keyof typeof COPY]> = [
  [/failed to fetch|networkerror|load failed|network request|fetch failed|timed? ?out|econn|offline/i, "offline"],
  [/jwt|refresh token|session (expired|not found|missing)|not authenticated|^unauthorized$/i, "session"],
  [/row-level security|permission denied|not authorized|forbidden|insufficient privilege/i, "denied"],
  [/duplicate key|already exists|23505/i, "duplicate"],
  [/violates|constraint|null value|invalid input|syntax error|pgrst|schema cache|does not exist|relation "|column "|\[object |typeerror|referenceerror|cannot read prop|is not a function|unexpected token|json|server function|internal server error|status code \d{3}|^error$/i, "generic"],
];

export function friendlyError(message: string, lang: NoticeLang = "en"): string {
  const text = message.trim();
  if (!text) return COPY.generic[lang];
  for (const [pattern, key] of RULES) {
    if (pattern.test(text)) return COPY[key][lang];
  }
  return text;
}

/** The language the app is showing, for code that runs outside a screen. */
export function noticeLang(): NoticeLang {
  if (typeof document === "undefined") return "en";
  const l = document.documentElement.lang.slice(0, 2);
  return l === "es" || l === "fr" ? l : "en";
}
