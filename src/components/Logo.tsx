import { Link } from "react-router-dom";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="jm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#65B8FF" />
          <stop offset="1" stopColor="#075FE8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#jm-g)" />
      <path d="M12 9.5v13l11-6.5z" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="JavMotion home">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight">
        Jav<span className="text-accent">Motion</span>
      </span>
    </Link>
  );
}
