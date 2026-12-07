import { AppLink } from "@/components/app-link";
import { decodePlan, planDays } from "@/lib/plan-engine";
import { PlanReadings } from "@/components/plan-readings";
import { PlanActions } from "@/components/plan-actions";
export const metadata = {
  title: "Preview a shared reading plan",
  robots: { index: false, follow: true },
  alternates: { canonical: "/plans/import" },
};
export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: encoded } = await searchParams;
  let spec;
  try {
    if (typeof encoded !== "string") throw new Error("Missing plan");
    spec = decodePlan(encoded);
  } catch {
    return (
      <main id="main-content" className="page-shell workspace-page narrow-page">
        <h1>A link out of place.</h1>
        <p className="muted">
          This reading plan link is incomplete, too large, or uses an
          unsupported format.
        </p>
        <AppLink className="button primary" href="/plans">
          Find a reading plan
        </AppLink>
      </main>
    );
  }
  const days = planDays(spec);
  return (
    <main id="main-content" className="page-shell workspace-page">
      <p className="eyebrow">A shared reading plan</p>
      <h1 className="plan-title">{spec.name}</h1>
      <p className="muted">
        Preview all {days.length} readings before adding this plan to your
        browser.
      </p>
      <div className="plan-detail-grid">
        <PlanReadings days={days} />
        <PlanActions spec={spec} label="Add to my plans" />
      </div>
      <p className="source-credit">
        Shared plans are reader-created. Check the readings and attachments
        before beginning.
      </p>
    </main>
  );
}
