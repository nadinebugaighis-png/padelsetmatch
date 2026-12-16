import padelodonticsSeal from "@/assets/padelodontics_seal.png.asset.json";
import laMoralejaLogo from "@/assets/la-moraleja-club-logo.jpeg.asset.json";
import elEstudianteLogo from "@/assets/club-el-estudiante-logo.png.asset.json";
import tenisLaMoralejaLogo from "@/assets/club-de-tenis-la-moraleja-logo.png.asset.json";
import ieUniversityLogo from "@/assets/ie-university-logo.webp.asset.json";

/**
 * Communities set up with their organiser, shown with their own round seal.
 * They always appear in the directory, even before anyone joins, and keep the
 * same city + neighbourhood shape as every other community.
 */
export type BrandedCommunity = { country: string; city: string; area: string; logo: string };

export const BRANDED_COMMUNITIES: BrandedCommunity[] = [
  { country: "United Kingdom", city: "London", area: "Padelodontics", logo: padelodonticsSeal.url },
  { country: "Spain", city: "Madrid", area: "Club de Pádel La Moraleja", logo: laMoralejaLogo.url },
  { country: "Spain", city: "Madrid", area: "Club El Estudiante", logo: elEstudianteLogo.url },
  { country: "Spain", city: "Madrid", area: "Club de Tenis La Moraleja", logo: tenisLaMoralejaLogo.url },
  { country: "Spain", city: "Madrid", area: "IE University", logo: ieUniversityLogo.url },
];
