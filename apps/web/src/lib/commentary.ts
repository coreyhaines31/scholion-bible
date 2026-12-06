import type { CommentaryChapter } from "./model";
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
