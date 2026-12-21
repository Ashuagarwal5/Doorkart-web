import "server-only";
// Optional, set in .env. Never invented: sections degrade gracefully when unset.
export const playStoreUrl = () => {
  const value = process.env.PLAY_STORE_URL;
  try {
    return value && new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
};
