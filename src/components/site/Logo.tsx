import { Link } from "@tanstack/react-router";
import { SITE_NAME } from "@/lib/brand";

export function Logo() {
  return (
    <Link to="/" className="font-display text-2xl tracking-[0.12em]" aria-label={`${SITE_NAME} home`}>
      {SITE_NAME}
    </Link>
  );
}
