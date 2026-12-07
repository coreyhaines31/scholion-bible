import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound } from "next/navigation";
import { readPack } from "@/lib/data.server";
import { planDays, type PublicPlan } from "@/lib/plan-engine";
import { PlanReadings } from "@/components/plan-readings";
import { PlanActions } from "@/components/plan-actions";
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  return (await readPack<PublicPlan[]>("plans.json")).map((plan) => ({
    slug: plan.slug,
  }));
}
export async function generateMetadata({ params }: Props) {
  return seoMetadata(`/plans/${(await params).slug}`);
}
export default async function PlanPage({ params }: Props) {
  const { slug } = await params,
    plan = (await readPack<PublicPlan[]>("plans.json")).find(
      (plan) => plan.slug === slug,
    );
  if (!plan) notFound();
  const days = planDays(plan.spec);
  return (
    <main id="main-content" className="page-shell workspace-page">
      <PageSchema path={`/plans/${slug}`} />
      <p className="eyebrow">
        <a href="/plans">Reading plans</a> / {plan.category}
      </p>
      <h1 className="plan-title">{plan.name}</h1>
      <p className="plan-description muted">{plan.description}</p>
      <div className="plan-stats">
        <span className="pill">{days.length} readings</span>
        <span className="pill">
          {days.reduce((sum, day) => sum + day.chapters.length, 0)} chapters
        </span>
        <span className="pill">At your pace</span>
      </div>
      <div className="plan-detail-grid">
        <section>
          <h2>The readings.</h2>
          <PlanReadings days={days} />
        </section>
        <PlanActions spec={plan.spec} slug={slug} />
      </div>
      <p className="source-credit">
        Original plan curation · Scholion Bible, CC BY 4.0. Chapter text is
        available in BSB, WEB and KJV.
      </p>
    </main>
  );
}
