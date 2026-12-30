let deferredInstallPrompt = null;
const installListeners = new Set();
const networkListeners = new Set();

export const registerServiceWorker = () => {
  if (typeof window !== "undefined" && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          reg.onupdatefound = () => {
            const worker = reg.installing;
            if (worker) {
              worker.onstatechange = () => {
                if (worker.state === "installed" && navigator.serviceWorker.controller) {
                  worker.postMessage({ type: "SKIP_WAITING" });
                }
              };
            }
          };
        })
        .catch(() => {});
    });

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installListeners.forEach((fn) => fn(true));
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installListeners.forEach((fn) => fn(false));
    });

    window.addEventListener("online", () => networkListeners.forEach((fn) => fn(true)));
    window.addEventListener("offline", () => networkListeners.forEach((fn) => fn(false)));
  }
};

export const promptPWAInstall = async () => {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installListeners.forEach((fn) => fn(false));
  return outcome === "accepted";
};

export const subscribeInstallPrompt = (cb) => {
  installListeners.add(cb);
  cb(Boolean(deferredInstallPrompt));
  return () => installListeners.delete(cb);
};

export const subscribeNetworkStatus = (cb) => {
  networkListeners.add(cb);
  cb(typeof navigator !== "undefined" ? navigator.onLine : true);
  return () => networkListeners.delete(cb);
};
