import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { readPack } from "@/lib/data.server";
import { planDays, type PublicPlan } from "@/lib/plan-engine";
import { SavedPlans } from "@/components/plan-tracker";
export const generateMetadata = () => seoMetadata("/plans");
export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ active?: string }>;
}) {
  const [plans, { active }] = await Promise.all([
    readPack<PublicPlan[]>("plans.json"),
    searchParams,
  ]);
  return (
    <main id="main-content" className="page-shell workspace-page">
      <PageSchema path="/plans" />
      <div className="page-top">
        <div>
          <p className="eyebrow">A little at a time.</p>
          <h1>Room for the Word.</h1>
          <p className="muted">A steady rhythm, at a pace you can return to.</p>
        </div>
        <a href="/plans/new" className="button primary">
          Build a reading plan
        </a>
      </div>
      <SavedPlans active={typeof active === "string" ? active : undefined} />
      <section>
        <div className="section-head">
          <h2>Find a place to begin.</h2>
        </div>
        <div className="plans-grid">
          {plans.map((plan, index) => {
            const days = planDays(plan.spec);
            return (
              <a
                className={`plan-card ${index === 0 ? "featured" : ""}`}
                href={`/plans/${plan.slug}`}
                key={plan.slug}
              >
                <p className="eyebrow">{plan.category}</p>
                <h3>{plan.name}</h3>
                <p className="muted">{plan.description}</p>
                <div className="plan-card-footer">
                  <span>{days.length} readings</span>
                  <span>Preview plan →</span>
                </div>
              </a>
            );
          })}
        </div>
      </section>
      <p className="source-credit">
        Plans use complete chapters. Your schedule and progress are kept
        locally, and can be exported from <a href="/library">your library</a>.
      </p>
    </main>
  );
}
