import { getArt, getMaps, getCommentary } from "@/lib/data.server";
import { PlanBuilder } from "@/components/plan-builder";
export const metadata = {
  title: "Build a reading plan",
  robots: { index: false, follow: true },
  alternates: { canonical: "/plans/new" },
};
export default async function NewPlanPage() {
  const [art, maps, genesis, psalms, john, nicodemus] = await Promise.all([
    getArt(),
    getMaps(),
    getCommentary("genesis", 1),
    getCommentary("psalms", 23),
    getCommentary("john", 1),
    getCommentary("john", 3),
  ]);
  const commentary = [
    [genesis, "Genesis 1"],
    [psalms, "Psalm 23"],
    [john, "John 1"],
    [nicodemus, "John 3"],
  ].map(([source, label]) => ({
    id: (source as typeof genesis).sections[0].id,
    label: label as string,
  }));
  return (
    <main id="main-content" className="page-shell workspace-page">
      <p className="eyebrow">
        <a href="/plans">Reading plans</a> / Build your own
      </p>
      <h1>A rhythm of your own.</h1>
      <p className="muted">
        Choose a passage, a book, or a longer path through the text.
      </p>
      <PlanBuilder art={art} maps={maps} commentary={commentary} />
    </main>
  );
}
