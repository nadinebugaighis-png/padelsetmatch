import { createFileRoute, Link } from "@tanstack/react-router";
import { useTr } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Terms of Service · PadelSetMatch" },
      { name: "description", content: "Terms of Service for PadelSetMatch, the padel community app, matches, coaching and events." },
      { property: "og:title", content: "Terms of Service · PadelSetMatch" },
      { property: "og:description", content: "Terms of Service for PadelSetMatch, the padel community app, matches, coaching and events." },
      { property: "og:url", content: "https://padelsetmatch.com/terms" },
    ],
    links: [{ rel: "canonical", href: "https://padelsetmatch.com/terms" }],
  }),
  component: Terms,
});

function Terms() {
  const tr = useTr();
  const sections = [
  [
    [
      "Using the club",
      "Uso de la comunidad",
      "Utilisation du club"
    ],
    [
      "You must be 18 or older, use one account and give accurate details with your real first name. Any profile photo must be of you. The app is free today. Any future paid membership will have separate pricing and terms before you subscribe.",
      "Debes tener 18 años o más, usar una sola cuenta y dar datos correctos con tu nombre real. La foto de perfil debe ser tuya. La app es gratuita hoy. Una futura membresía de pago tendrá precios y condiciones aparte antes de suscribirte.",
      "Vous devez avoir au moins 18 ans, un seul compte et des informations exactes avec votre vrai prénom. Toute photo de profil doit être la vôtre. L’app est gratuite aujourd’hui. Une future adhésion payante aura des tarifs et conditions distincts avant souscription."
    ]
  ],
  [
    [
      "Respect and safety",
      "Respeto y seguridad",
      "Respect et sécurité"
    ],
    [
      "Zero tolerance for objectionable content or abusive users. No harassment, hate, threats, sexual content, scams, impersonation or spam. Report content using the app’s report controls; block players from their profile menu. Reports are reviewed within 24 hours. Breaches can lead to content removal, suspension or a ban. Contact us to appeal.",
      "Tolerancia cero con el contenido ofensivo y los usuarios abusivos. No se permite acoso, odio, amenazas, contenido sexual, estafas, suplantación ni spam. Usa los controles de denuncia y bloquea desde el menú del perfil. Revisamos denuncias en 24 horas. Las infracciones pueden causar retirada de contenido, suspensión o expulsión. Puedes recurrir escribiéndonos.",
      "Tolérance zéro pour les contenus répréhensibles et les utilisateurs abusifs. Harcèlement, haine, menaces, contenu sexuel, escroqueries, usurpation et spam sont interdits. Signalez dans l’app et bloquez depuis le profil. Les signalements sont examinés sous 24 heures. Une infraction peut entraîner retrait, suspension ou exclusion. Contactez-nous pour contester."
    ]
  ],
  [
    [
      "Games, courts and lessons",
      "Partidos, pistas y clases",
      "Matchs, terrains et cours"
    ],
    [
      "A listed game does not reserve a court. Confirm access, price and cancellation terms with the venue or host. Booking links open outside services. Meet at supervised clubs where possible; hosts must mark private courts. Coaches set their rates and are responsible for qualifications, insurance and lesson terms. A request is confirmed only when accepted. We do not collect lesson payments or certify coaches.",
      "Publicar un partido no reserva la pista. Confirma acceso, precio y cancelación con el club o anfitrión. Los enlaces de reserva abren servicios externos. Juega en clubes supervisados cuando sea posible; las pistas privadas deben indicarse. Cada entrenador responde de tarifas, cualificaciones, seguro y condiciones. La solicitud solo se confirma al aceptarse. No cobramos clases ni certificamos entrenadores.",
      "Un match publié ne réserve pas de terrain. Confirmez accès, prix et annulation avec le club ou l’hôte. Les liens ouvrent des services externes. Privilégiez les clubs encadrés ; les terrains privés doivent être indiqués. Chaque coach est responsable de ses tarifs, qualifications, assurance et conditions. Une demande n’est confirmée qu’après acceptation. Nous ne percevons pas les paiements des cours et ne certifions pas les coachs."
    ]
  ],
  [
    [
      "Events and leagues",
      "Eventos y ligas",
      "Événements et ligues"
    ],
    [
      "Check the organiser: PadelSetMatch-hosted events are labelled. Independent organisers run their own events. A vote or announcement is not a paid entry or guaranteed place. Prices, inclusions, schedule and refund terms must be provided before payment. Consumer rights still apply.",
      "Consulta quién organiza: los eventos de PadelSetMatch están identificados. Los organizadores independientes gestionan los suyos. Votar o ver un anuncio no garantiza plaza ni inscripción pagada. Antes de pagar deben indicarse precio, inclusiones, calendario y devoluciones. Se mantienen tus derechos como consumidor.",
      "Vérifiez l’organisateur : les événements PadelSetMatch sont identifiés. Les organisateurs indépendants gèrent les leurs. Un vote ou une annonce ne garantit ni place ni inscription payée. Prix, prestations, calendrier et remboursements doivent être précisés avant paiement. Les droits des consommateurs restent applicables."
    ]
  ],
  [
    [
      "Your content",
      "Tu contenido",
      "Votre contenu"
    ],
    [
      "You own your content and grant us a limited licence to display it to its intended audience and operate the service. Chats may be reviewed for reported abuse or lawful requests. Playing style facts follow the Privacy Policy. Notifications can show names and message previews on lock screens.",
      "Tu contenido es tuyo. Nos concedes una licencia limitada para mostrarlo a su público y prestar el servicio. Los chats pueden revisarse por denuncias o solicitudes legales. Los datos de Afinidad de juego siguen la Política de Privacidad. Las notificaciones pueden mostrar nombres y mensajes en la pantalla bloqueada.",
      "Votre contenu vous appartient. Vous nous accordez une licence limitée pour l’afficher à son public et faire fonctionner le service. Les chats peuvent être examinés en cas de signalement ou de demande légale. Les faits de style de jeu suivent la politique de confidentialité. Les notifications peuvent afficher noms et messages sur l’écran verrouillé."
    ]
  ],
  [
    [
      "Leaving and responsibility",
      "Baja y responsabilidad",
      "Départ et responsabilité"
    ],
    [
      "Delete your account from Me → Settings → Delete my account. Deletion is permanent; profile, messages and Playing style answers are erased within 30 days. Safety records may remain for up to 12 months. We cannot guarantee suitable games, attendance or other players’ identity. Legal responsibilities, including for our own events, and mandatory consumer rights are not excluded.",
      "Elimina tu cuenta en Yo → Ajustes → Eliminar mi cuenta. Es definitivo; perfil, mensajes y respuestas de Afinidad de juego se borran en 30 días. Los registros de seguridad pueden conservarse hasta 12 meses. No garantizamos partidos adecuados, asistencia ni identidad de jugadores. No se excluyen responsabilidades legales, incluidas las de nuestros eventos, ni derechos obligatorios del consumidor.",
      "Supprimez votre compte dans Moi → Réglages → Supprimer mon compte. C’est définitif ; profil, messages et réponses de style de jeu sont effacés sous 30 jours. Les registres de sécurité peuvent rester jusqu’à 12 mois. Nous ne garantissons pas matchs adaptés, présence ou identité des joueurs. Les responsabilités légales, y compris pour nos événements, et les droits impératifs ne sont pas exclus."
    ]
  ],
  [
    [
      "Legal details",
      "Información legal",
      "Informations légales"
    ],
    [
      "By creating an account you accept these terms and the End User Licence Agreement above. Spanish law applies, with Madrid’s competent courts subject to mandatory consumer protections. We notify you in the app before material changes take effect. Moorish Arches S.L., Madrid, Spain, operates PadelSetMatch.",
      "Al crear una cuenta aceptas estas condiciones y el acuerdo de licencia de usuario anterior. Rige la ley española y los tribunales competentes de Madrid, sin perjuicio de las protecciones obligatorias del consumidor. Avisaremos en la app antes de cambios importantes. PadelSetMatch es operada por Moorish Arches S.L., Madrid, España.",
      "En créant un compte, vous acceptez ces conditions et le contrat de licence utilisateur ci-dessus. Le droit espagnol s’applique, avec les tribunaux compétents de Madrid sous réserve des protections impératives. Les changements importants sont annoncés dans l’app avant leur entrée en vigueur. PadelSetMatch est exploitée par Moorish Arches S.L., Madrid, Espagne."
    ]
  ]
];
  return (
    <main className="bg-[var(--paper)] min-h-screen max-w-2xl mx-auto px-6 pt-10 pb-36 text-[var(--ink)]/90 space-y-5 break-words">
      <Link to="/" className="text-xs uppercase tracking-widest">← {tr("Home", "Inicio", "Accueil")}</Link>
      <h1 className="text-display text-4xl">{tr("Terms of Service", "Términos del servicio", "Conditions d’utilisation")}</h1>
      <p className="text-sm">{tr("Last updated: 27 December 2026", "Última actualización: 27 de diciembre de 2026", "Mise à jour : 27 décembre 2026")}</p>
      <p>{tr("PadelSetMatch is a personal padel community around your neighborhood and the clubs where you play. These are the rules for being part of it.", "PadelSetMatch es una comunidad personal de pádel alrededor de tu barrio y los clubes donde juegas. Estas son sus normas.", "PadelSetMatch est une communauté personnelle de padel autour de votre quartier et de vos clubs. Voici les règles pour en faire partie.")}</p>
      {sections.map(([heading, body], i) => (
        <section key={i} className="space-y-2 border-t border-[var(--ink)]/16 pt-5">
          <h2 className="text-display text-2xl">{tr(heading?.[0] ?? "", heading?.[1] ?? "", heading?.[2] ?? "")}</h2>
          <p className="text-sm leading-relaxed">{tr(body?.[0] ?? "", body?.[1] ?? "", body?.[2] ?? "")}</p>
        </section>
      ))}
      <p className="text-sm">{tr("Questions, appeals or data deletion:", "Consultas, recursos o eliminación de datos:", "Questions, recours ou suppression de données :")} <a href="mailto:Nadine@padelsetmatch.com" className="underline">Nadine@padelsetmatch.com</a>. {tr("Do not send your password.", "No envíes tu contraseña.", "N’envoyez pas votre mot de passe.")}</p>
      <nav aria-label={tr("Legal and help", "Legal y ayuda", "Informations et aide")} className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
        <Link to="/delete-account" className="underline">{tr("Account deletion", "Eliminar la cuenta", "Suppression du compte")}</Link>
        <Link to="/support" className="underline">{tr("Support & safety", "Ayuda y seguridad", "Aide et sécurité")}</Link>
        <Link to="/privacy" className="underline">{tr("Privacy Policy", "Política de Privacidad", "Politique de confidentialité")}</Link>
      </nav>
    </main>
  );
}
