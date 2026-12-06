import { notFound } from "next/navigation";
import { LogoConcepts } from "@/components/brand/logo-concepts";
export const metadata = {
  title: "Original logo sketches",
  robots: { index: false, follow: false },
};
export default function OriginalReview() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main id="main-content" className="page-shell identity-page">
      <LogoConcepts original />
    </main>
  );
}
