import { text, list } from "./safe.js";

/* Small helpers for the Board. Profiles come from the database, so
   everything is cleaned before display: a record with an odd name or
   skill list must never be able to blank the page. */

const TONES = [
  { bg: "#fef0e6", fg: "#8a3d07" },
  { bg: "#e8f7ee", fg: "#0b5c30" },
  { bg: "#e1eefe", fg: "#043873" },
  { bg: "#fff3d0", fg: "#6e5000" },
];

export function initials(name) {
  const parts = text(name, "?").trim().split(/\s+/);
  const first = parts[0].charAt(0);
  const second = parts.length > 1 ? parts[1].charAt(0) : "";
  return (first + second).toUpperCase();
}

/* The same person always gets the same colour. */
export function toneFor(key) {
  let sum = 0;
  for (const ch of String(key)) sum += ch.charCodeAt(0);
  return TONES[sum % TONES.length];
}

export function personId(person) {
  return person.uid || person.email;
}

export function cleanPerson(person) {
  return { ...person, name: text(person.name, "Unnamed student"), institution: text(person.institution), offers: list(person.offers), needs: list(person.needs) };
}

export function ratingText(person) {
  const rating = typeof person.rating === "number" ? person.rating.toFixed(1) : "New";
  const trades = typeof person.trades === "number" ? person.trades : 0;
  return rating + " · " + trades + (trades === 1 ? " trade" : " trades");
}

export function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
