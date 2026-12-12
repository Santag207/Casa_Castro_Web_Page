import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getSEO, SITE_URL } from "../data/seo";

function setMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Al cambiar de página, actualiza lo mismo que trae el HTML publicado. */
export function usePageSEO() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = getSEO(pathname);
    document.title = seo.title;
    setMeta("description", seo.description);
    setMeta("robots", seo.indexar ? "index, follow, max-image-preview:large" : "noindex, follow");
    setMeta("og:title", seo.title, true);
    setMeta("og:description", seo.description, true);
    setMeta("og:url", SITE_URL + seo.path, true);
    setMeta("og:image", SITE_URL + seo.imagen, true);

    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!seo.indexar) return void link?.remove();
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = SITE_URL + seo.path;
  }, [pathname]);
}
