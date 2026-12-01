import { useEffect } from "react";

const DEFAULT_TITLE = "JavMotion — Learn DSA in Java, animated";
const DEFAULT_DESC = "Learn Data Structures & Algorithms in Java with real code running step by step, animated.";

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Updates document title and meta / Open Graph description for the active route. */
export function usePageMeta(title = DEFAULT_TITLE, description = DEFAULT_DESC) {
  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
  }, [title, description]);
}
