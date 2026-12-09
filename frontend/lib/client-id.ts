const CLIENT_ID_KEY = "cube-nexus-client-id";

export function getClientId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `c-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function resetClientId(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CLIENT_ID_KEY);
  window.localStorage.removeItem("cube-nexus-recent-jobs");
}
