import { useEffect, useState } from "react";

/**
 * Routage minimal par hash : fonctionne sur Netlify comme en PWA hors
 * ligne, et le bouton retour d'Android ramène à l'écran précédent.
 */
export type Route =
  | { name: "home" }
  | { name: "intro"; then: "mission" | "home" }
  | { name: "hq" }
  | { name: "rooms" }
  | { name: "match"; id: string }
  | { name: "records" }
  | { name: "social" }
  | { name: "shop" }
  | {
      name: "account";
      mode: "login" | "register";
      returnTo?: "rooms" | "social" | "records";
    }
  | { name: "mission"; id: string }
  | { name: "training" }
  /** Initiation au protocole César. `offer` : affiche d'abord la proposition. */
  | { name: "tutorial"; offer: boolean; returnTo?: string }
  | { name: "settings" };

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "") || "/";
  const [p, query = ""] = path.split("?");
  const parts = p.split("/").filter(Boolean);
  switch (parts[0]) {
    case "intro":
      return {
        name: "intro",
        then:
          new URLSearchParams(query).get("then") === "home"
            ? "home"
            : "mission",
      };
    case "qg":
      return { name: "hq" };
    case "salons":
      return { name: "rooms" };
    case "partie":
      return parts[1]
        ? { name: "match", id: decode(parts[1]) }
        : { name: "rooms" };
    case "palmares":
      return { name: "records" };
    case "contacts":
      return { name: "social" };
    case "boutique":
      return { name: "shop" };
    case "compte": {
      const q = new URLSearchParams(query);
      const back = q.get("retour");
      return {
        name: "account",
        mode: q.get("mode") === "register" ? "register" : "login",
        returnTo:
          back === "rooms" || back === "social" || back === "records"
            ? back
            : undefined,
      };
    }
    case "mission":
      return parts[1]
        ? { name: "mission", id: decode(parts[1]) }
        : { name: "hq" };
    case "entrainement":
      return { name: "training" };
    case "initiation": {
      const q = new URLSearchParams(query);
      return {
        name: "tutorial",
        offer: q.get("offre") === "1",
        returnTo: q.get("retour") ?? undefined,
      };
    }
    case "parametres":
      return { name: "settings" };
    default:
      return { name: "home" };
  }
}

export function href(r: Route): string {
  switch (r.name) {
    case "home":
      return "#/";
    case "intro":
      return `#/intro?then=${r.then}`;
    case "hq":
      return "#/qg";
    case "rooms":
      return "#/salons";
    case "match":
      return "#/partie/" + encodeURIComponent(r.id);
    case "records":
      return "#/palmares";
    case "social":
      return "#/contacts";
    case "shop":
      return "#/boutique";
    case "account":
      return (
        "#/compte?mode=" + r.mode + (r.returnTo ? "&retour=" + r.returnTo : "")
      );
    case "mission":
      return `#/mission/${encodeURIComponent(r.id)}`;
    case "training":
      return "#/entrainement";
    case "tutorial": {
      const q = new URLSearchParams();
      if (r.offer) q.set("offre", "1");
      if (r.returnTo) q.set("retour", r.returnTo);
      const qs = q.toString();
      return `#/initiation${qs ? `?${qs}` : ""}`;
    }
    case "settings":
      return "#/parametres";
  }
}

export function navigate(r: Route, opts: { replace?: boolean } = {}) {
  const h = href(r);
  if (opts.replace) {
    history.replaceState(null, "", h);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = h;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(window.location.hash),
  );
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
