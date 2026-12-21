import type { CommentaryChapter, CommentarySection } from "./model";

export function passageHeading(section: CommentarySection) {
  // Opening sections can also contain the book title and contributor credits.
  const quote = section.paragraphs.findIndex((line) => /^\d+\s/.test(line));
  const heading = section.paragraphs[quote - 1];
  return section.headings.includes(heading) ? heading : section.title;
}

export function commentaryExcerpt(commentary: CommentaryChapter) {
  for (const section of commentary.sections) {
    const text = section.paragraphs.find(
      (paragraph) => paragraph.length > 180 && !/^\d+\s/.test(paragraph),
    );
    if (text)
      return {
        title: section.title,
        startVerse: section.startVerse,
        endVerse: section.endVerse,
        text:
          text.length > 700
            ? `${text.slice(0, 697).replace(/\s+\S*$/, "")}…`
            : text,
      };
  }
  return null;
}
