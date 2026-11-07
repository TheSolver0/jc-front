/**
 * Enregistre le service worker (production uniquement) et signale
 * qu'une mise à jour est prête. Le rechargement n'est jamais forcé :
 * le joueur choisit le moment (pas d'interruption en pleine mission).
 */
export function registerServiceWorker(onUpdateReady: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  const start = async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      // Premier passage : clients.claim() change le contrôleur sans qu'il
      // faille recharger. On ne recharge que lors d'une vraie mise à jour.
      const hadController = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloading || !hadController) return;
        reloading = true;
        window.location.reload();
      });

      const offer = (worker: ServiceWorker) =>
        onUpdateReady(() => worker.postMessage({ type: "SKIP_WAITING" }));

      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) offer(w);
        });
      });
      // Vérifie les mises à jour quand l'application revient au premier plan.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") void reg.update();
      });
    } catch {
      /* hors ligne ou navigateur non compatible : le jeu fonctionne sans SW */
    }
  };
  if (document.readyState === "complete") void start();
  else window.addEventListener("load", () => void start(), { once: true });
}
