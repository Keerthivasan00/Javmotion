import { Link } from "react-router-dom";

/** Aspect ratio of public/logo-mark.png (116 × 96). */
const MARK_RATIO = 116 / 96;

/** The orbit + {▶} icon. The wordmark stays as HTML text so it follows the theme colours. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <img
      src="/logo-mark.png"
      alt=""
      aria-hidden="true"
      width={Math.round(size * MARK_RATIO)}
      height={size}
      draggable={false}
      className="shrink-0 select-none"
    />
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-lg" aria-label="JavMotion home">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight">
        Jav<span className="text-accent">Motion</span>
      </span>
    </Link>
  );
}
