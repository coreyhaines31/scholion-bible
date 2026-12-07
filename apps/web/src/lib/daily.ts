import data from "../../../../data/packs/daily.json";
export const popularOpenings = [
  { book: "genesis", chapter: 1 },
  { book: "john", chapter: 3 },
  { book: "psalms", chapter: 23 },
  { book: "john", chapter: 1 },
  { book: "matthew", chapter: 5 },
  { book: "romans", chapter: 8 },
  { book: "isaiah", chapter: 40 },
  { book: "revelation", chapter: 21 },
];
export function chooseOpening(
  previous?: string,
  random: () => number = Math.random,
) {
  const choices = popularOpenings.filter(
    (item) => `${item.book}.${item.chapter}` !== previous,
  );
  return choices[
    Math.floor(Math.max(0, Math.min(0.999999, random())) * choices.length)
  ];
}
export function dailySelection(date = new Date().toISOString().slice(0, 10)) {
  const timestamp = Date.parse(`${date}T12:00:00Z`);
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== date
  )
    throw new Error("Invalid daily date");
  const day = Math.floor(timestamp / 86400000),
    index = (length: number) => ((day % length) + length) % length;
  return {
    date,
    verse: data.verses[index(data.verses.length)],
    fact: data.facts[index(data.facts.length)],
  };
}
export type DailySelection = ReturnType<typeof dailySelection>;
