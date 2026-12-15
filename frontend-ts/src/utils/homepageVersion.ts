const POLL_INTERVAL = 60_000;
const RELOADED_FOR_KEY = "htnova:last-refreshed-version";

function canRefresh() {
  if (window.location.pathname !== "/" || document.visibilityState !== "visible") return false;
  if (document.querySelector("[data-htn-native-install]")) return false;
  // Never discard homepage chat drafts or other form input.
  if (document.activeElement?.matches("input, textarea, select, [contenteditable='true']")) return false;
  return !Array.from(document.querySelectorAll("textarea")).some((input) => input.value.trim());
}

export function watchHomepageVersion(
  currentBuildId: string,
  reload: () => void = () => window.location.reload(),
) {
  if (!currentBuildId) return;
  const controller = new AbortController();
  let checking = false;
  let reloading = false;

  async function check() {
    if (checking || reloading || !canRefresh()) return;
    checking = true;
    try {
      const response = await fetch("/htn-version.json", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) return;
      const data = (await response.json()) as { buildId?: unknown } | null;
      const id = data?.buildId;
      if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(id) || id === currentBuildId) return;
      if (controller.signal.aborted || !canRefresh()) return;
      // Browsers that prevent sessionStorage skip auto-reloads to avoid a refresh loop.
      if (sessionStorage.getItem(RELOADED_FOR_KEY) === id) return;
      sessionStorage.setItem(RELOADED_FOR_KEY, id);
      reloading = true;
      reload();
    } catch {
      // A network hiccup, private storage restriction or unfinished deployment is not an update.
    } finally {
      checking = false;
    }
  }

  const timer = window.setInterval(check, POLL_INTERVAL);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  void check();

  return () => {
    controller.abort();
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("focus", check);
  };
}
