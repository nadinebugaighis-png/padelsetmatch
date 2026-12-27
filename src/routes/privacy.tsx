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
  return (
    <main className="bg-[var(--paper)] min-h-screen max-w-2xl mx-auto px-6 py-10 text-[var(--ink)]/90 space-y-4">
      <Link to="/" className="text-xs uppercase tracking-widest text-[var(--ink)]/82">← {tr("Home", "Inicio", "Accueil")}</Link>
      <h1 className="text-display text-4xl">{tr("Privacy Policy", "Política de Privacidad", "Politique de confidentialité")}</h1>
      <p className="text-sm text-[var(--ink)]/82">
        {tr("Last updated:", "Última actualización:", "Dernière mise à jour :")} 27 December 2026
      </p>

      <p>
        {tr(
          "PadelSetMatch is a padel community app operated by Moorish Arches S.L. (Madrid, Spain). This page explains what data we collect, how we use it, and the rights you have under the EU General Data Protection Regulation (GDPR) and Spanish data protection law (LOPDGDD).",
          "PadelSetMatch es una app de comunidad de pádel operada por Moorish Arches S.L. (Madrid, España). Esta página explica qué datos recogemos, cómo los usamos y qué derechos tienes según el Reglamento General de Protección de Datos (RGPD) y la ley española de protección de datos (LOPDGDD).",
          "PadelSetMatch est une app communautaire de padel exploitée par Moorish Arches S.L. (Madrid, Espagne). Cette page explique quelles données nous collectons, comment nous les utilisons et les droits dont vous disposez au titre du RGPD et de la loi espagnole sur la protection des données (LOPDGDD).",
        )}
      </p>

      <h2 className="text-display text-2xl mt-6">1. {tr("Data controller", "Responsable del tratamiento", "Responsable du traitement")}</h2>
      <p>
        {tr(
          'Moorish Arches S.L. is the data controller. For any privacy request you can contact us via the "Make this app better" box on your Profile screen with the word "Privacy" in your message.',
          'Moorish Arches S.L. es el responsable del tratamiento. Para cualquier solicitud de privacidad puedes escribirnos desde el apartado "Mejora esta app" de tu perfil incluyendo la palabra "Privacidad" en el mensaje.',
          'Moorish Arches S.L. est le responsable du traitement. Pour toute demande relative à la confidentialité, contactez-nous via l\'encadré « Améliorer cette app » de votre profil en indiquant le mot « Confidentialité ».',
        )}
      </p>

      <p>{tr("For privacy or league-contact deletion requests, email", "Para solicitudes de privacidad o eliminación de datos de contacto de la liga, escribe a", "Pour les demandes de confidentialité ou de suppression des coordonnées de ligue, écrivez à")} <a href="mailto:Nadine@padelsetmatch.com" className="underline">Nadine@padelsetmatch.com</a>. {tr("Do not send your password.", "No envíes tu contraseña.", "N’envoyez pas votre mot de passe.")}</p>

      <h2 className="text-display text-2xl mt-6">2. {tr("What we collect", "Qué recogemos", "Ce que nous collectons")}</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("Account: email, hashed password (or Google/Apple sign-in identifier).", "Cuenta: correo electrónico, contraseña cifrada (o identificador de acceso con Google/Apple).", "Compte : e-mail, mot de passe haché (ou identifiant de connexion Google/Apple).")}</li>
        <li>{tr("Profile you enter: first name, age bracket, gender, cities/clubs you play at, languages, padel level, photo, short bio, ranked traits and availability windows.", "Perfil que introduces: nombre, franja de edad, género, ciudades/clubes donde juegas, idiomas, nivel de pádel, foto, biografía breve, rasgos ordenados y franjas de disponibilidad.", "Profil que vous renseignez : prénom, tranche d'âge, genre, villes/clubs où vous jouez, langues, niveau de padel, photo, courte bio, traits classés et créneaux de disponibilité.")}</li>
        <li>{tr("Activity needed to run the service: matches you host or join, invites, ratings, reports and blocks.", "Actividad necesaria para el servicio: partidos que organizas o a los que te apuntas, invitaciones, valoraciones, reportes y bloqueos.", "Activité nécessaire au service : matchs que vous organisez ou rejoignez, invitations, évaluations, signalements et blocages.")}</li>
        <li>{tr("Messages you send to other players inside the app (stored so the chat works, see §5).", "Mensajes que envías a otros jugadores dentro de la app (se almacenan para que el chat funcione, ver §5).", "Messages envoyés aux autres joueurs dans l'app (stockés pour que le chat fonctionne, voir §5).")}</li>
        <li>{tr("League interest page: your answer and, only if you choose to leave them, your first name and WhatsApp number, used solely to contact you about that league. Ask us to delete them at any time (§10).", "Página de interés de la liga: tu respuesta y, solo si decides dejarlos, tu nombre y número de WhatsApp, usados únicamente para contactarte sobre esa liga. Puedes pedirnos que los eliminemos en cualquier momento (§10).", "Page d'intérêt pour la ligue : votre réponse et, seulement si vous choisissez de les laisser, votre prénom et numéro WhatsApp, utilisés uniquement pour vous contacter au sujet de cette ligue. Vous pouvez demander leur suppression à tout moment (§10).")}</li>
        <li>{tr("Community content: posts, optional photos, likes and comments, displayed with your player identity to the audience of that community feed. Shared match links can show match details to people outside the app.", "Contenido de la comunidad: publicaciones, fotos opcionales, me gusta y comentarios, con tu identidad de jugador para el público de ese espacio. Los enlaces de partidos compartidos pueden mostrar detalles a personas fuera de la app.", "Contenu communautaire : publications, photos facultatives, mentions J’aime et commentaires, avec votre identité pour le public du fil concerné. Les liens de matchs partagés peuvent montrer des détails hors de l’app.")}</li>
        <li>{tr("Coaching and events: coach status, published slots, club, rate, lesson requests and confirmations, class and pozo participation, and league votes. Booking a lesson shares the request with the coach; confirmed lesson details are visible to its participants.", "Entrenamiento y eventos: condición de entrenador, horarios publicados, club, tarifa, solicitudes y confirmaciones, participación en clases y pozos, y votos de la liga. La solicitud se comparte con el entrenador; los detalles de una clase confirmada son visibles para sus participantes.", "Cours et événements : statut de coach, créneaux, club, tarif, demandes et confirmations, participation aux cours et pozos, votes de ligue. La demande est transmise au coach ; les détails confirmés sont visibles aux participants.")}</li>
        <li>{tr("Notifications: device tokens or browser push subscriptions and notification preferences. Availability check-ins can announce your first name, playing time and community to eligible local players, even after you close the app.", "Notificaciones: tokens del dispositivo o suscripciones push del navegador y preferencias. Indicar que estás libre puede anunciar tu nombre, horario y comunidad a jugadores locales que cumplan los criterios, incluso después de cerrar la app.", "Notifications : jetons d’appareil ou abonnements push du navigateur et préférences. Une disponibilité peut annoncer votre prénom, horaire et communauté aux joueurs locaux concernés, même après fermeture de l’app.")}</li>
      </ul>

      <h2 className="text-display text-2xl mt-6">3. {tr("What we do NOT collect", "Qué NO recogemos", "Ce que nous ne collectons PAS")}</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("Your last name (unless you choose to type it).", "Tus apellidos (salvo que decidas escribirlos).", "Votre nom de famille (sauf si vous le saisissez).")}</li>
        <li>{tr("Payment data: the app is currently free.", "Datos de pago: la app es gratuita por ahora.", "Données de paiement : l'app est gratuite actuellement.")}</li>
        <li>{tr("Precise GPS location. You type your cities/clubs yourself.", "Ubicación GPS precisa. Tú mismo escribes tus ciudades/clubes.", "Localisation GPS précise. Vous saisissez vous-même vos villes/clubs.")}</li>
        <li>{tr("Advertising identifiers or advertising pixels. Visitor analytics and app diagnostics are described in §9.", "Identificadores publicitarios ni píxeles publicitarios. La analítica de visitas y los diagnósticos de la app se describen en el §9.", "Identifiants publicitaires ou pixels publicitaires. Les statistiques de visite et diagnostics sont décrits au §9.")}</li>
      </ul>

      <h2 className="text-display text-2xl mt-6">4. {tr("Who can see what", "Quién ve qué", "Qui voit quoi")}</h2>
      <p>
        {tr(
          "Your first name, photo, age bracket, gender, level, cities/clubs, languages, bio, ranked traits and availability are visible to other signed-in padel players: this is what makes the directory work. Your email, exact age, blocks, reports and private feedback are not shown to other players. Playing style answers follow the disclosure rules in §5. League contact details are available only to authorised administrators, not to other players or the public.",
          "Tu nombre, foto, franja de edad, género, nivel, ciudades/clubes, idiomas, biografía, rasgos y disponibilidad son visibles para otros jugadores registrados: así funciona el directorio. Tu correo, edad exacta, bloqueos, reportes y comentarios privados no se muestran a otros jugadores. Las respuestas de Afinidad de juego siguen las reglas del §5. Los datos de contacto de la liga solo están disponibles para administradores autorizados, no para otros jugadores ni el público.",
          "Votre prénom, photo, tranche d'âge, genre, niveau, villes/clubs, langues, bio, traits et disponibilités sont visibles par les autres joueurs connectés : c'est ce qui fait fonctionner l'annuaire. Votre e-mail, âge exact, blocages, signalements et retours privés ne sont pas montrés aux autres joueurs. Les réponses sur le style de jeu suivent les règles du §5. Les coordonnées pour la ligue sont accessibles uniquement aux administrateurs autorisés, pas aux joueurs ni au public.",
        )}
      </p>

      <h2 className="text-display text-2xl mt-6">5. {tr("Messages and Playing style answers", "Mensajes y respuestas de Afinidad de juego", "Messages et réponses sur le style de jeu")}</h2>
      <p>
        <b>{tr(
          "Your answers are processed automatically for compatibility. Private chats are reviewed only when needed for safety or legal requests.",
          "Tus respuestas se procesan automáticamente para la compatibilidad. Los chats privados solo se revisan por seguridad o requerimientos legales.",
          "Vos réponses sont traitées automatiquement pour la compatibilité. Les chats privés ne sont examinés que pour la sécurité ou des demandes légales.",
        )}</b>{" "}
        {tr(
          "We are not interested in the content of your conversations. It's yours.",
          "No nos interesa el contenido de tus conversaciones: es tuyo.",
          "Le contenu de vos conversations ne nous intéresse pas. Il vous appartient.",
        )}
      </p>
      <p>
        {tr(
          "Messages are stored in Lovable Cloud, for one reason: so the chat feature works across devices and so we can respond if you report abuse. The only situations in which a human at Moorish Arches S.L. would ever open a specific conversation are:",
          "Los mensajes se guardan en Lovable Cloud, por un único motivo: para que el chat funcione entre dispositivos y para poder responder si tú reportas un abuso. Las únicas situaciones en las que una persona de Moorish Arches S.L. abriría una conversación concreta son:",
          "Les messages sont stockés dans Lovable Cloud, pour une seule raison : que le chat fonctionne sur tous les appareils et que nous puissions réagir si vous signalez un abus. Les seuls cas où une personne de Moorish Arches S.L. ouvrirait une conversation précise sont :",
        )}
      </p>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("You (or the other party) file a report about that specific chat.", "Tú (o la otra persona) reportáis ese chat concreto.", "Vous (ou l'autre partie) signalez ce chat précis.")}</li>
        <li>{tr("We receive a lawful order from a Spanish or EU authority.", "Recibimos una orden legal de una autoridad española o de la UE.", "Nous recevons une injonction légale d'une autorité espagnole ou européenne.")}</li>
      </ul>
      <p>
        {tr(
          "Compatibility uses your answers and relevant profile details for automated matching, including AI processing through Lovable AI and its model providers. Raw answer records are not exposed to other players. Selected on-court facts can appear on your player card; other shared facts are disclosed only for identical answers between a verified pair. AI summaries use only answers the viewing player is allowed to learn. Private chat messages are not sent for compatibility processing. We do not use this data for advertising profiles.",
          "La compatibilidad utiliza tus respuestas y los datos pertinentes de tu perfil para encontrar compañeros, incluido el procesamiento de IA mediante Lovable AI y sus proveedores de modelos. Los registros originales de respuestas no se muestran a otros jugadores. Algunos datos de juego pueden aparecer en tu tarjeta; otros datos compartidos solo se revelan para respuestas idénticas entre una pareja verificada. Los resúmenes de IA utilizan solo respuestas que el jugador que consulta puede conocer. Los mensajes privados no se envían para calcular la compatibilidad. No usamos estos datos para perfiles publicitarios.",
          "La compatibilité utilise vos réponses et les informations pertinentes de votre profil pour trouver des partenaires, notamment via Lovable AI et ses fournisseurs de modèles. Les réponses brutes ne sont pas accessibles aux autres joueurs. Certains faits de jeu peuvent figurer sur votre carte ; les autres faits communs sont révélés uniquement pour des réponses identiques entre deux joueurs vérifiés. Les résumés IA utilisent uniquement les réponses autorisées pour le lecteur. Les messages privés ne sont pas transmis pour calculer la compatibilité. Ces données ne servent pas à créer des profils publicitaires.",
        )}
      </p>

      <h2 className="text-display text-2xl mt-6">6. {tr("Legal bases (GDPR Art. 6)", "Bases jurídicas (RGPD Art. 6)", "Bases légales (RGPD art. 6)")}</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("Contract (Art. 6.1.b): creating your account, storing your profile, running matches and chat.", "Contrato (Art. 6.1.b): crear tu cuenta, guardar tu perfil, gestionar partidos y chat.", "Contrat (art. 6.1.b) : création du compte, conservation du profil, gestion des matchs et du chat.")}</li>
        <li>{tr("Legitimate interest (Art. 6.1.f): preventing abuse, no-shows, spam and fraud, measuring use of the service and diagnosing faults, subject to your applicable rights and choices.", "Interés legítimo (Art. 6.1.f): prevenir abusos, ausencias, spam y fraude, medir el uso del servicio y diagnosticar fallos, sujeto a tus derechos y opciones aplicables.", "Intérêt légitime (art. 6.1.f) : prévention des abus, absences, spam et fraude, mesure de l’usage et diagnostic des erreurs, sous réserve de vos droits et choix applicables.")}</li>
        <li>{tr("Consent (Art. 6.1.a): optional push notifications and optional league contact details for league invitations; you can withdraw at any time.", "Consentimiento (Art. 6.1.a): notificaciones push y datos de contacto opcionales para invitaciones de la liga; puedes retirarlo cuando quieras.", "Consentement (art. 6.1.a) : notifications push et coordonnées facultatives pour les invitations de ligue ; vous pouvez le retirer à tout moment.")}</li>
        <li>{tr("Legal obligation (Art. 6.1.c): responding to lawful requests from authorities.", "Obligación legal (Art. 6.1.c): responder a requerimientos legales de las autoridades.", "Obligation légale (art. 6.1.c) : réponse aux demandes légales des autorités.")}</li>
      </ul>

      <h2 className="text-display text-2xl mt-6">7. {tr("How long we keep data", "Cuánto tiempo conservamos los datos", "Durée de conservation")}</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("Profile & messages: as long as your account exists. When you delete your account they are permanently erased within 30 days (the delay covers backup rotation).", "Perfil y mensajes: mientras exista tu cuenta. Al eliminarla se borran definitivamente en un plazo de 30 días (el margen cubre la rotación de copias de seguridad).", "Profil et messages : tant que votre compte existe. À sa suppression, ils sont effacés définitivement sous 30 jours (délai lié à la rotation des sauvegardes).")}</li>
        <li>{tr("Reports & safety records: up to 12 months after account deletion, so a banned user can't simply re-register.", "Reportes y registros de seguridad: hasta 12 meses tras eliminar la cuenta, para evitar que un usuario expulsado se registre de nuevo.", "Signalements et registres de sécurité : jusqu'à 12 mois après la suppression du compte, pour éviter qu'un utilisateur banni ne se réinscrive.")}</li>
        <li>{tr("Server logs: up to 30 days for security and debugging.", "Registros del servidor: hasta 30 días por seguridad y depuración.", "Journaux serveur : jusqu'à 30 jours pour la sécurité et le débogage.")}</li>
      </ul>

      <h2 className="text-display text-2xl mt-6">8. {tr("Where data is stored: subprocessors", "Dónde se almacenan los datos: subencargados", "Où sont stockées les données : sous-traitants")}</h2>
      <p>{tr("We use the following services to operate the app. External services may process data outside your country; their privacy policies explain their handling and safeguards:", "Utilizamos los siguientes servicios para gestionar la app. Los servicios externos pueden tratar datos fuera de tu país; sus políticas de privacidad explican el tratamiento y sus garantías:", "Nous utilisons les services suivants pour faire fonctionner l’app. Les services externes peuvent traiter des données hors de votre pays ; leurs politiques expliquent leur traitement et leurs garanties :")}</p>
      <ul className="list-disc pl-6 space-y-1">
        <li>{tr("Lovable Cloud: hosting, account authentication, app records, photos, messages, diagnostics and owner notifications. Lovable AI and its model providers process the permitted profile details and answers used for game-fit summaries.", "Lovable Cloud: alojamiento, autenticación, registros de la app, fotos, mensajes, diagnósticos y avisos al organizador. Lovable AI y sus proveedores procesan los datos de perfil y respuestas permitidos para los resúmenes de afinidad de juego.", "Lovable Cloud : hébergement, authentification, données de l’app, photos, messages, diagnostics et notifications à l’organisateur. Lovable AI et ses fournisseurs traitent les données de profil et réponses autorisées pour les résumés de jeu.")}</li>
        <li>{tr('Google / Apple: only if you choose "Sign in with Google" or "Sign in with Apple" (verifies your identity).', 'Google / Apple: solo si eliges "Iniciar sesión con Google" o "Iniciar sesión con Apple" (verifica tu identidad).', 'Google / Apple, uniquement si vous choisissez « Se connecter avec Google » ou « Se connecter avec Apple » (vérification d\'identité).')}</li>
      </ul>
      <p>
        {tr(
          "Access inside the database is protected by row-level security: players can access only the information allowed for their account. Authorised administrators and service processes can access data when needed to operate the app, manage league enquiries, handle safety reports or respond to legal requests.",
          "El acceso a la base de datos está protegido con seguridad a nivel de fila: los jugadores solo pueden acceder a la información permitida para su cuenta. Los administradores autorizados y los procesos del servicio pueden acceder a datos para gestionar la app, consultas de la liga, reportes de seguridad o solicitudes legales.",
          "L'accès à la base de données est protégé par la sécurité au niveau des lignes : les joueurs accèdent uniquement aux informations autorisées pour leur compte. Les administrateurs autorisés et les processus du service peuvent accéder aux données pour gérer l’app, les demandes de ligue, les signalements ou les demandes légales.",
        )}
      </p>

      <p>{tr("If you enable push notifications, we send notification content and delivery identifiers to Apple for native iPhone delivery, or to your browser’s push provider, such as Apple, Google, Mozilla or Microsoft, for web delivery. Notifications may show player names and message previews on your lock screen. You can manage permissions on your device and notification preferences in the app.", "Si activas notificaciones push, enviamos el contenido y los identificadores de entrega a Apple para iPhone, o al proveedor push del navegador, como Apple, Google, Mozilla o Microsoft, para la web. Pueden mostrar nombres y vistas previas en la pantalla bloqueada. Puedes gestionar los permisos en el dispositivo y las preferencias en la app.", "Si vous activez les notifications, nous transmettons leur contenu et les identifiants à Apple pour l’iPhone, ou au fournisseur push du navigateur, tel qu’Apple, Google, Mozilla ou Microsoft, pour le web. Des noms et aperçus peuvent apparaître sur l’écran verrouillé. Gérez les permissions sur votre appareil et les préférences dans l’app.")}</p>
      <p>{tr("Court-booking and WhatsApp links take you to external services. Opening them shares your request with that service; reservation links may include campaign tags and WhatsApp links may prefill match details. You choose whether to send the message. These services apply their own terms and privacy policies. Optional league contact submissions are stored privately and sent to the organiser as an email notification.", "Los enlaces de reservas y WhatsApp abren servicios externos. Al abrirlos compartes la solicitud con ese servicio; pueden incluir etiquetas de campaña o rellenar detalles del partido en un mensaje. Tú decides si lo envías. Estos servicios aplican sus propias condiciones y políticas. Los contactos opcionales de la liga se guardan de forma privada y se envían al organizador por correo.", "Les liens de réservation et WhatsApp ouvrent des services externes. Votre demande leur est transmise ; les liens peuvent contenir des balises de campagne ou préremplir les détails du match. Vous décidez d’envoyer le message. Ces services appliquent leurs conditions et politiques. Les coordonnées facultatives de ligue sont stockées en privé et notifiées à l’organisateur par e-mail.")}</p>

      <h2 className="text-display text-2xl mt-6">9. {tr("Cookies, browser storage and analytics", "Cookies, almacenamiento y analítica", "Cookies, stockage et statistiques")}</h2>
      <p>{tr("We use browser storage to keep you signed in and remember your language, notice acknowledgement and settings. Unsaved signup details are kept on your device for up to one week and cleared when your profile is saved. The public league poll saves a voting key on your device to help prevent repeat votes.", "Usamos almacenamiento del navegador para mantener tu sesión y recordar idioma, avisos y ajustes. Los datos de registro sin guardar se conservan en tu dispositivo hasta una semana y se borran al guardar el perfil. La votación pública guarda una clave en tu dispositivo para evitar votos repetidos.", "Nous utilisons le stockage du navigateur pour votre session, langue, avis et réglages. Les données d’inscription non enregistrées restent sur votre appareil jusqu’à une semaine et sont effacées à l’enregistrement du profil. Le sondage public conserve une clé sur votre appareil pour éviter les votes répétés.")}</p>
      <p>{tr("Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.", "Nuestro proveedor de alojamiento establece una cookie estrictamente necesaria. Garantiza que todas las páginas que cargues procedan de la misma versión del sitio. No contiene información sobre ti y caduca en un máximo de 7 días.", "Notre hébergeur utilise un cookie strictement nécessaire. Il garantit que chaque page provient de la même version du site. Il ne contient aucune information sur vous et expire sous 7 jours.")}</p>
      <p>{tr("We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. Our notice acknowledges the information; it does not ask for or change analytics consent.", "Registramos clics y otras acciones de todos los visitantes, salvo que el navegador envíe una señal Global Privacy Control. Nuestro aviso confirma que has leído la información; no solicita ni modifica el consentimiento de analítica.", "Nous enregistrons les clics et autres actions de chaque visiteur, sauf si son navigateur envoie un signal Global Privacy Control. Notre avis confirme la lecture ; il ne demande ni ne modifie le consentement aux statistiques.")}</p>
      <p>{tr("We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you.", "Contamos estadísticas básicas de todos los visitantes, independientemente de lo que elijan en el aviso de cookies: páginas visitadas, tiempo en página, velocidad y errores. Esto no usa cookies ni te identifica.", "Nous comptons les statistiques de base pour chaque visiteur, quel que soit son choix sur notre avis de cookies : pages, durée, vitesse et erreurs. Cela n’utilise pas de cookies et ne vous identifie pas.")}</p>
      <p>{tr("Lovable visitor analytics records pages visited, where visitors came from, country, browser, operating system and device type, time on page, page speed, errors, clicks and app events such as opening court-booking links or joining through Playtomic. It uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. Detailed data is kept for 90 days and daily summaries for a year.", "La analítica de Lovable registra páginas visitadas, procedencia, país, navegador, sistema operativo y tipo de dispositivo, tiempo en página, velocidad, errores, clics y eventos como abrir reservas de pista o apuntarse en Playtomic. No usa cookies, no guarda nada en tu dispositivo, no conserva direcciones IP ni identifica visitantes. Los datos detallados se conservan 90 días y los resúmenes diarios un año.", "Les statistiques Lovable enregistrent les pages, provenance, pays, navigateur, système et type d’appareil, durée, vitesse, erreurs, clics et événements tels que l’ouverture de réservations ou l’inscription via Playtomic. Elles n’utilisent pas de cookies, ne stockent rien sur votre appareil, ne conservent pas les adresses IP et n’identifient pas les visiteurs. Les détails sont conservés 90 jours, les résumés quotidiens un an.")}</p>
      <p>{tr("Lovable collects this data for us.", "Lovable recoge estos datos para nosotros.", "Lovable collecte ces données pour nous.")} <a href="https://lovable.dev/privacy" className="underline" target="_blank" rel="noopener noreferrer">{tr("Lovable’s privacy policy", "Política de privacidad de Lovable", "Politique de confidentialité de Lovable")}</a> {tr("explains how it handles it.", "explica cómo los trata.", "explique leur traitement.")}</p>
      <p>{tr("Separately, our own app diagnostics send page views, app events, error messages, error stacks, device/browser information, app version and a random session identifier to Lovable Cloud. This is on by default and uses session storage plus a locally saved queue for reports awaiting delivery. You can turn it off in Me using “Share usage & crash data”; this stops our diagnostics, not Lovable visitor analytics.", "Por separado, nuestros diagnósticos envían visitas, eventos, mensajes y detalles de errores, información del navegador/dispositivo, versión y un identificador aleatorio de sesión a Lovable Cloud. Están activados por defecto y usan almacenamiento de sesión y una cola local de informes pendientes. Puedes desactivarlos en Yo con «Compartir uso y fallos»; esto detiene nuestros diagnósticos, no la analítica de visitas de Lovable.", "Séparément, nos diagnostics envoient pages, événements, messages et traces d’erreurs, informations d’appareil/navigateur, version et identifiant de session aléatoire à Lovable Cloud. Activés par défaut, ils utilisent le stockage de session et une file locale des rapports en attente. Vous pouvez les désactiver dans Moi avec « Partager l’usage et les plantages » ; cela arrête nos diagnostics, pas les statistiques Lovable.")}</p>

      <h2 className="text-display text-2xl mt-6">10. {tr("Your rights (GDPR)", "Tus derechos (RGPD)", "Vos droits (RGPD)")}</h2>
      <p>
        {tr(
          "You have the right to access, rectify, export, restrict, object to and delete your data, and to withdraw consent at any time. Account deletion requires confirmation and is permanent. You also have the right to lodge a complaint with the Spanish Data Protection Agency (AEPD).",
          "Tienes derecho a acceder, rectificar, exportar, limitar, oponerte y suprimir tus datos, y a retirar tu consentimiento en cualquier momento. Eliminar la cuenta requiere confirmación y es permanente. También puedes presentar una reclamación ante la Agencia Española de Protección de Datos (AEPD).",
          "Vous avez le droit d'accéder, rectifier, exporter, limiter, vous opposer et supprimer vos données, et de retirer votre consentement à tout moment. La suppression nécessite confirmation et est définitive. Vous pouvez aussi déposer une réclamation auprès de l'Agence espagnole de protection des données (AEPD).",
        )}{" "}
        <a className="underline" href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">aepd.es</a>
      </p>

      <p>{tr("For account deletion steps that you can read without signing in, see", "Para consultar los pasos de eliminación sin iniciar sesión, visita", "Pour lire les étapes de suppression sans connexion, consultez")} <Link to="/delete-account" className="underline">{tr("Delete your account or data", "Eliminar tu cuenta o tus datos", "Supprimer votre compte ou vos données")}</Link>. {tr("In the app, open Me, Settings, then Delete my account and confirm. If you cannot access your account, email the privacy contact above.", "En la app, abre Yo, Ajustes, Eliminar mi cuenta y confirma. Si no puedes acceder, escribe al contacto de privacidad indicado arriba.", "Dans l’app, ouvrez Moi, Réglages, Supprimer mon compte et confirmez. Si vous ne pouvez pas accéder au compte, écrivez au contact indiqué ci-dessus.")}</p>

      <h2 className="text-display text-2xl mt-6">11. {tr("Age", "Edad", "Âge")}</h2>
      <p>
        {tr(
          "PadelSetMatch is for players aged 18 or older. We do not knowingly collect data from minors. If you believe a minor has created an account, please report the profile inside the app and we will remove it.",
          "PadelSetMatch es para jugadores de 18 años o más. No recogemos datos de menores a sabiendas. Si crees que un menor ha creado una cuenta, repórtala en la app y la eliminaremos.",
          "PadelSetMatch s'adresse aux joueurs de 18 ans ou plus. Nous ne collectons pas sciemment de données de mineurs. Si vous pensez qu'un mineur a créé un compte, signalez le profil dans l'app et nous le supprimerons.",
        )}
      </p>

      <h2 className="text-display text-2xl mt-6">12. {tr("Changes to this policy", "Cambios en esta política", "Modifications de cette politique")}</h2>
      <p>
        {tr(
          "If we make material changes we will notify you inside the app before the changes take effect.",
          "Si hacemos cambios importantes te avisaremos dentro de la app antes de que entren en vigor.",
          "En cas de modifications importantes, nous vous en informerons dans l'app avant leur entrée en vigueur.",
        )}
      </p>

      <div className="pt-6 text-sm">
        <Link to="/terms" className="underline">← {tr("Terms of Service", "Términos del servicio", "Conditions d'utilisation")}</Link>
      </div>
    </main>
  );
}
