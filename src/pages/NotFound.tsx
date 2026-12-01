import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { usePageMeta } from "../lib/meta";

export function NotFoundPage() {
  usePageMeta("Page Not Found — JavMotion", "That topic or page does not exist on JavMotion.");
  return (
    <div className="grid min-h-full place-items-center px-4 py-16 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-xl border border-border bg-surface text-accent">
          <Compass size={26} />
        </div>
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted">That topic doesn’t exist. Try the sidebar or press Ctrl+K.</p>
        <Link to="/" className="mt-6 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:brightness-110">
          Go home
        </Link>
      </div>
    </div>
  );
}
