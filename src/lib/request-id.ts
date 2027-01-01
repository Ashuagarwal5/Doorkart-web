// One retry key per attempted request, kept in this tab: sending the same request again returns the same case.
export function requestIdFor(storageKey: string, fingerprint: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (saved?.fingerprint === fingerprint && typeof saved.id === "string") return saved.id as string;
  } catch {}
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ id, fingerprint }));
  } catch {}
  return id;
}

export function forgetRequestId(storageKey: string) {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {}
}
