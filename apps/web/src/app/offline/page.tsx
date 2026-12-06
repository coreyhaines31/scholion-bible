import { OfflineReader } from "@/components/offline-reader";
export const metadata = {
  title: "Your saved Bible",
  robots: { index: false, follow: false },
};
export default function OfflinePage() {
  return <OfflineReader />;
}
