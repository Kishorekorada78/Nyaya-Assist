import { useLang } from "./main";

// Offer local spelling suggestions only. Never alter the recognized legal facts silently.
const places = [
  "Andhra Pradesh",
  "Telangana",
  "Visakhapatnam",
  "Hyderabad",
  "Vijayawada",
  "Bengaluru",
  "Chennai",
  "Srikakulam",
  "Vizianagaram",
  "Rajahmundry",
  "Kakinada",
  "Anakapalle",
  "Guntur",
  "Nellore",
  "Kurnool",
  "Tirupati",
  "Secunderabad",
  "Warangal",
  "Karimnagar",
  "Amaravati",
  "Anantapur",
  "Eluru",
  "Machilipatnam",
];

function sound(value: string) {
  return value
    .toLowerCase()
    .replace(/sh/g, "s")
    .replace(/[aeiouh\s]/g, "")
    .replace(/z/g, "s")
    .replace(/d/g, "t")
    .replace(/g/g, "k")
    .replace(/(.)\1+/g, "$1");
}

export function PlaceSuggestions({
  value,
  change,
}: {
  value: string;
  change: (text: string) => void;
}) {
  const { t } = useLang();
  const words = Array.from(value.matchAll(/[a-z]+/gi));
  const matches = [];
  for (let i = 0; i < words.length && matches.length < 3; i++) {
    for (let size = Math.min(3, words.length - i); size >= 1; size--) {
      const start = words[i].index;
      const last = words[i + size - 1];
      const end = last.index + last[0].length;
      const phrase = value.slice(start, end);
      if (phrase.length < 7 || phrase.length > 28 || /[^a-z ]/i.test(phrase))
        continue;
      const code = sound(phrase);
      const place = places.find((name) => sound(name) === code);
      if (!place || place.toLowerCase() === phrase.toLowerCase()) continue;
      matches.push({ start, end, phrase, place });
      i += size - 1;
      break;
    }
  }
  if (!matches.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <small>{t("Check the place name", "ప్రాంతం పేరు సరిచూడండి")}</small>
      {matches.map(({ start, end, phrase, place }) => (
        <button
          type="button"
          className="chip"
          key={start}
          onClick={() =>
            change(value.slice(0, start) + place + value.slice(end))
          }
        >
          {phrase} → {place}?
        </button>
      ))}
    </div>
  );
}
