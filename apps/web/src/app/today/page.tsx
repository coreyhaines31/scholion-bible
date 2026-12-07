import { connection } from "next/server";
import { DailyToday } from "@/components/daily-today";
import { dailySelection } from "@/lib/daily";
export const metadata = {
  title: "Today’s verse & fact",
  robots: { index: false, follow: true },
  alternates: { canonical: "/today" },
};
export default async function Today() {
  await connection();
  return (
    <main id="main-content" className="page-shell workspace-page narrow-page">
      <h1>A little to return to.</h1>
      <DailyToday initial={dailySelection()} />
    </main>
  );
}
