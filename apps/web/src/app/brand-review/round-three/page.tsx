import { notFound } from "next/navigation";
import { RoundThreeReview } from "@/components/brand/round-three-review";
import "./review.css";

export const metadata = {
  title: "Four new logo directions for Scholion",
  robots: { index: false, follow: false },
};

export default function LogoRoundThree() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main id="main-content" className="r3-page">
      <RoundThreeReview />
    </main>
  );
}
