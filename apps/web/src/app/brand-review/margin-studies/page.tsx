import { notFound } from "next/navigation";
import { LogoConcepts } from "@/components/brand/logo-concepts";

export const metadata = {
  title: "Earlier margin studies",
  robots: { index: false, follow: false },
};

export default function MarginStudies() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main id="main-content" className="page-shell identity-page">
      <LogoConcepts />
    </main>
  );
}
