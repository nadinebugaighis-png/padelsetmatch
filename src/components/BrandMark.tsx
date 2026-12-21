import { Link } from "@tanstack/react-router";
import wordmark from "@/assets/padel-set-match-wordmark.webp.asset.json";

type Props = {
  size?: "sm" | "md" | "lg";
  to?: string;
  className?: string;
  priority?: boolean;
};

export function BrandMark({ size = "md", to = "/", className = "", priority = false }: Props) {
  // aspect ratio ~ 1179 / 188 ≈ 6.27
  const height =
    size === "sm"
      ? "h-5 md:h-6"
      : size === "lg"
      ? "h-9 md:h-11 lg:h-12"
      : "h-8 md:h-9 lg:h-10";

  return (
    <Link
      to={to}
      className={`inline-flex items-center ${className}`}
      aria-label="Padel Set Match, home"
    >
      <img
        src={wordmark.url}
        alt="Padel Set Match"
        width={1179}
        height={188}
        fetchPriority={priority ? "high" : "auto"}
        className={`${height} w-auto select-none`}
        draggable={false}
      />
    </Link>
  );
}
