import { useSyncExternalStore } from "react";

/* Matches the phone/tablet breakpoint in admin.css. */
const QUERY = "(max-width: 820px)";

function subscribe(onChange) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useNarrowScreen() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
}
