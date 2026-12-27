import { createFileRoute, Link } from "@tanstack/react-router";
import { useTr } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy · PadelSetMatch" },
      { name: "description", content: "How PadelSetMatch collects, stores and protects your data. Available in English, Español and Français." },
      { property: "og:title", content: "Privacy Policy · PadelSetMatch" },
      { property: "og:description", content: "How PadelSetMatch collects, stores and protects your data. Available in English, Español and Français." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://padelsetmatch.com/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://padelsetmatch.com/privacy" }],
  }),
  component: Privacy,
});

function Privacy() {
  const tr = useTr();
  const sections = [
  [
    [
      "What we keep",
      "Qué guardamos",
      "Ce que nous conservons"
    ],
    [
      "Account and profile details you provide, including email or Apple/Google sign-in identifiers, first name, photo, level, playing style, chosen communities and availability. We also store games, lesson requests, event entries, league votes, posts, likes, comments, messages, reports, blocks and notification settings. No precise GPS location, advertising identifiers or advertising pixels. The app does not collect payment details.",
      "Datos de cuenta y perfil que facilitas: correo o identificadores de Apple/Google, nombre, foto, nivel, Afinidad de juego, comunidades y disponibilidad. También guardamos partidos, solicitudes de clases, inscripciones, votos, publicaciones, me gusta, comentarios, mensajes, denuncias, bloqueos y ajustes de notificaciones. No recogemos GPS preciso, identificadores ni píxeles publicitarios. La app no recoge datos de pago.",
      "Informations fournies pour le compte et le profil : e-mail ou identifiants Apple/Google, prénom, photo, niveau, style de jeu, communautés et disponibilités. Nous conservons aussi matchs, demandes de cours, inscriptions, votes, publications, mentions J’aime, commentaires, messages, signalements, blocages et réglages des notifications. Pas de GPS précis, identifiants ou pixels publicitaires. L’app ne collecte pas de données de paiement."
    ]
  ],
  [
    [
      "Who sees it",
      "Quién lo ve",
      "Qui y accède"
    ],
    [
      "Other signed-in players can see your player profile and availability, not your email, blocks or reports. Posts are visible to their feed’s audience. Shared match links can show match details outside the app. Lesson requests go to the coach; confirmed details go to participants. Optional league names and WhatsApp numbers are private, accessible only to authorised administrators and emailed to the organiser for league contact. They are not shown to players or the public.",
      "Otros jugadores registrados ven tu perfil y disponibilidad, no tu correo, bloqueos ni denuncias. Las publicaciones se muestran al público de su espacio. Los enlaces de partidos pueden mostrar detalles fuera de la app. Las solicitudes de clases llegan al entrenador; las confirmaciones, a los participantes. Los nombres y WhatsApp opcionales de la liga son privados, solo para administradores autorizados y el organizador por correo. No se muestran a jugadores ni al público.",
      "Les joueurs connectés voient votre profil et vos disponibilités, pas votre e-mail, blocages ou signalements. Les publications sont visibles au public du fil. Les liens partagés peuvent montrer des détails de match hors de l’app. Les demandes de cours vont au coach, les confirmations aux participants. Les noms et numéros WhatsApp facultatifs de ligue sont privés, réservés aux administrateurs autorisés et envoyés par e-mail à l’organisateur. Ils ne sont pas montrés aux joueurs ni au public."
    ]
  ],
  [
    [
      "Messages and Playing style",
      "Mensajes y Afinidad de juego",
      "Messages et style de jeu"
    ],
    [
      "Chats are stored to work across devices and reviewed only for reported abuse or lawful requests. Playing style uses relevant profile details and answers, including permitted AI processing through Lovable AI and its model providers. Raw answer records are not shown to players. Selected on-court facts can be public; other facts require identical answers between a verified pair. AI summaries use only disclosable answers, never private chat messages.",
      "Los chats se guardan para funcionar entre dispositivos y solo se revisan por denuncias o solicitudes legales. Afinidad de juego utiliza perfil y respuestas pertinentes, incluido procesamiento permitido por Lovable AI y sus proveedores. Las respuestas originales no se muestran a jugadores. Algunos datos de juego pueden ser públicos; otros requieren respuestas idénticas entre una pareja verificada. Los resúmenes usan solo respuestas permitidas, nunca chats privados.",
      "Les chats sont conservés pour fonctionner entre appareils et examinés uniquement pour signalements ou demandes légales. Le style de jeu utilise profil et réponses pertinents, avec traitement IA autorisé par Lovable AI et ses fournisseurs. Les réponses brutes ne sont pas montrées aux joueurs. Certains faits de jeu peuvent être publics ; d’autres nécessitent des réponses identiques entre deux joueurs vérifiés. Les résumés utilisent uniquement les réponses autorisées, jamais les chats privés."
    ]
  ],
  [
    [
      "Services and notifications",
      "Servicios y notificaciones",
      "Services et notifications"
    ],
    [
      "Lovable Cloud hosts accounts, app records, photos, chats and diagnostics. Google or Apple verifies your identity if you choose its sign-in. External providers may process data outside your country; their policies describe safeguards. Enabling push shares device/subscription identifiers and notification content with Apple or your browser’s push provider (including Google, Mozilla or Microsoft). Availability can announce your name, time and community to eligible local players. Names and message previews may appear on lock screens. Manage permission on your device and preferences in the app.",
      "Lovable Cloud aloja cuentas, registros, fotos, chats y diagnósticos. Google o Apple verifica tu identidad si eliges ese acceso. Los proveedores externos pueden tratar datos fuera de tu país; sus políticas describen las garantías. Activar push comparte identificadores y contenido con Apple o el proveedor del navegador (como Google, Mozilla o Microsoft). Tu disponibilidad puede anunciar nombre, horario y comunidad a jugadores locales. Nombres y mensajes pueden aparecer en la pantalla bloqueada. Gestiona permisos en el dispositivo y preferencias en la app.",
      "Lovable Cloud héberge comptes, données, photos, chats et diagnostics. Google ou Apple vérifie votre identité si vous choisissez sa connexion. Les fournisseurs externes peuvent traiter des données hors de votre pays ; leurs politiques décrivent les garanties. Activer les notifications transmet identifiants et contenu à Apple ou au fournisseur du navigateur (notamment Google, Mozilla ou Microsoft). Votre disponibilité peut annoncer prénom, horaire et communauté aux joueurs locaux. Des noms et aperçus peuvent apparaître sur l’écran verrouillé. Gérez les permissions sur l’appareil et les préférences dans l’app."
    ]
  ],
  [
    [
      "Browser storage and external links",
      "Almacenamiento y enlaces externos",
      "Stockage et liens externes"
    ],
    [
      "Browser storage remembers sign-in, language, settings, notices and a public voting key. Unsaved signup details remain on your device for up to one week and clear when saved. Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days. Booking and WhatsApp links open outside services under their own policies; they may include campaign tags or prefilled match details. You choose whether to send a WhatsApp message.",
      "El navegador recuerda sesión, idioma, ajustes, avisos y una clave de votación pública. Los datos de registro sin guardar permanecen hasta una semana y se borran al guardar. El alojamiento establece una cookie estrictamente necesaria para cargar la misma versión del sitio en todas las páginas. No contiene datos sobre ti y caduca en 7 días. Los enlaces de reservas y WhatsApp abren servicios con sus propias políticas; pueden incluir etiquetas de campaña o detalles del partido. Tú decides si envías el mensaje.",
      "Le navigateur mémorise session, langue, réglages, avis et clé de vote public. Les détails d’inscription non enregistrés restent jusqu’à une semaine et sont effacés à l’enregistrement. L’hébergeur utilise un cookie strictement nécessaire pour charger la même version du site sur chaque page. Il ne contient aucune information sur vous et expire sous 7 jours. Les liens de réservation et WhatsApp ouvrent des services soumis à leurs politiques ; ils peuvent inclure balises de campagne ou détails du match. Vous décidez d’envoyer le message."
    ]
  ],
  [
    [
      "Visitor statistics",
      "Estadísticas de visitas",
      "Statistiques de visite"
    ],
    [
      "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and doesn’t identify you. The notice acknowledges information; it does not change analytics consent.",
      "Registramos clics y otras acciones de todos los visitantes, salvo si el navegador envía Global Privacy Control. Contamos visitas, tiempo en página, velocidad y errores de todos los visitantes, independientemente del aviso de cookies. No usa cookies ni te identifica. El aviso confirma la lectura; no cambia el consentimiento de analítica.",
      "Nous enregistrons clics et autres actions pour chaque visiteur, sauf si le navigateur envoie Global Privacy Control. Nous comptons pages, durée, vitesse et erreurs pour tous les visiteurs, quel que soit le choix sur l’avis de cookies. Cela n’utilise pas de cookies et ne vous identifie pas. L’avis confirme la lecture ; il ne modifie pas le consentement."
    ]
  ],
  [
    [
      "What analytics records",
      "Qué registra la analítica",
      "Données statistiques"
    ],
    [
      "Lovable visitor analytics records pages visited, where visitors came from, country, browser, operating system, device type, time on page, loading speed, errors, clicks and app events such as court-booking and Playtomic links. It uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Detailed data is kept for 90 days and daily summaries for a year.",
      "La analítica de Lovable registra páginas, procedencia, país, navegador, sistema operativo, dispositivo, tiempo, velocidad, errores, clics y eventos como enlaces de reservas y Playtomic. No usa cookies, no guarda nada en tu dispositivo, no conserva IP ni identifica visitantes. Los detalles se conservan 90 días y los resúmenes diarios un año.",
      "Les statistiques Lovable enregistrent pages, provenance, pays, navigateur, système, appareil, durée, vitesse, erreurs, clics et événements comme les liens de réservation et Playtomic. Sans cookies ni stockage sur votre appareil, elles ne conservent pas d’IP et n’identifient pas les visiteurs. Détails conservés 90 jours, résumés quotidiens un an."
    ]
  ],
  [
    [
      "App diagnostics",
      "Diagnósticos de la app",
      "Diagnostics de l’app"
    ],
    [
      "Separately, app diagnostics send page views, events, error messages/stacks, device/browser details, app version and a random session identifier to Lovable Cloud. They are on by default and use session storage and a locally saved delivery queue. Switch off “Share usage & crash data” on Me to stop these diagnostics, not Lovable visitor analytics.",
      "Por separado, los diagnósticos envían páginas, eventos, mensajes y detalles de errores, dispositivo/navegador, versión e identificador aleatorio de sesión a Lovable Cloud. Están activos por defecto y usan almacenamiento de sesión y una cola local. Desactiva «Compartir uso y fallos» en Yo para detenerlos, no la analítica de visitas de Lovable.",
      "Séparément, les diagnostics envoient pages, événements, messages et traces d’erreurs, appareil/navigateur, version et identifiant aléatoire de session à Lovable Cloud. Activés par défaut, ils utilisent stockage de session et file locale. Désactivez « Partager l’usage et les plantages » dans Moi pour les arrêter, sans arrêter les statistiques Lovable."
    ]
  ],
  [
    [
      "Purpose and retention",
      "Finalidad y conservación",
      "Finalité et conservation"
    ],
    [
      "Under GDPR, we use contract to run your account, games and chats; legitimate interests for safety, usage measurement and faults, subject to your rights; consent for optional push and league contact; and legal obligations for lawful requests. Profiles and messages remain while your account exists and are erased within 30 days of deletion. Safety records may remain up to 12 months; server logs up to 30 days. PadelSetMatch is for adults only.",
      "Según el RGPD, usamos contrato para cuenta, partidos y chats; interés legítimo para seguridad, medición y errores, sujeto a tus derechos; consentimiento para push y contacto opcional de liga; y obligación legal para requerimientos. Perfil y mensajes permanecen mientras exista la cuenta y se borran en 30 días al eliminarla. Seguridad: hasta 12 meses; registros del servidor: hasta 30 días. Solo para adultos.",
      "Selon le RGPD : contrat pour compte, matchs et chats ; intérêts légitimes pour sécurité, mesure et erreurs, sous réserve de vos droits ; consentement pour notifications et contact facultatif de ligue ; obligations légales pour les demandes. Profil et messages restent pendant le compte et sont effacés sous 30 jours après suppression. Sécurité : jusqu’à 12 mois ; journaux serveur : jusqu’à 30 jours. Adultes uniquement."
    ]
  ],
  [
    [
      "Your rights",
      "Tus derechos",
      "Vos droits"
    ],
    [
      "Moorish Arches S.L., Madrid, Spain, is the data controller. Request access, correction, export, restriction, objection or deletion, or withdraw consent, using the contact below. Delete your account in Me → Settings → Delete my account. You may complain to Spain’s AEPD. We notify you in the app before material policy changes take effect.",
      "Moorish Arches S.L., Madrid, España, es responsable del tratamiento. Solicita acceso, rectificación, exportación, limitación, oposición, eliminación o retira consentimiento mediante el contacto de abajo. Elimina tu cuenta en Yo → Ajustes → Eliminar mi cuenta. Puedes reclamar ante la AEPD. Avisaremos en la app antes de cambios importantes.",
      "Moorish Arches S.L., Madrid, Espagne, est responsable du traitement. Demandez accès, rectification, exportation, limitation, opposition ou suppression, ou retirez le consentement via le contact ci-dessous. Supprimez le compte dans Moi → Réglages → Supprimer mon compte. Vous pouvez saisir l’AEPD espagnole. Les changements importants sont annoncés dans l’app avant application."
    ]
  ]
];
  return (
    <main className="bg-[var(--paper)] min-h-screen max-w-2xl mx-auto px-6 pt-10 pb-36 text-[var(--ink)]/90 space-y-5 break-words">
      <Link to="/" className="text-xs uppercase tracking-widest">← {tr("Home", "Inicio", "Accueil")}</Link>
      <h1 className="text-display text-4xl">{tr("Privacy Policy", "Política de Privacidad", "Politique de confidentialité")}</h1>
      <p className="text-sm">{tr("Last updated: 27 December 2026", "Última actualización: 27 de diciembre de 2026", "Mise à jour : 27 décembre 2026")}</p>
      <p>{tr("Your community is personal. This policy explains what we keep, who sees it and your choices under GDPR and Spanish data protection law.", "Tu comunidad es personal. Esta política explica qué guardamos, quién lo ve y tus opciones según el RGPD y la ley española de protección de datos.", "Votre communauté est personnelle. Cette politique explique ce que nous conservons, qui y accède et vos choix selon le RGPD et le droit espagnol.")}</p>
      {sections.map(([heading, body], i) => (
        <section key={i} className="space-y-2 border-t border-[var(--ink)]/16 pt-5">
          <h2 className="text-display text-2xl">{tr(heading?.[0] ?? "", heading?.[1] ?? "", heading?.[2] ?? "")}</h2>
          <p className="text-sm leading-relaxed">{tr(body?.[0] ?? "", body?.[1] ?? "", body?.[2] ?? "")}</p>
        </section>
      ))}
      <p className="text-sm">{tr("Lovable collects this data for us.", "Lovable recoge estos datos para nosotros.", "Lovable collecte ces données pour nous.")} <a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer" className="underline">{tr("Lovable’s privacy policy", "Política de privacidad de Lovable", "Politique de confidentialité de Lovable")}</a> {tr("explains how it handles it.", "explica cómo los trata.", "explique leur traitement.")}</p>
      <p className="text-sm"><a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className="underline">Agencia Española de Protección de Datos (AEPD)</a></p>
      <p className="text-sm">{tr("Questions, appeals or data deletion:", "Consultas, recursos o eliminación de datos:", "Questions, recours ou suppression de données :")} <a href="mailto:Nadine@padelsetmatch.com" className="underline">Nadine@padelsetmatch.com</a>. {tr("Do not send your password.", "No envíes tu contraseña.", "N’envoyez pas votre mot de passe.")}</p>
      <nav aria-label={tr("Legal and help", "Legal y ayuda", "Informations et aide")} className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
        <Link to="/delete-account" className="underline">{tr("Account deletion", "Eliminar la cuenta", "Suppression du compte")}</Link>
        <Link to="/support" className="underline">{tr("Support & safety", "Ayuda y seguridad", "Aide et sécurité")}</Link>
        <Link to="/terms" className="underline">{tr("Terms of Service", "Términos del servicio", "Conditions d’utilisation")}</Link>
      </nav>
    </main>
  );
}
