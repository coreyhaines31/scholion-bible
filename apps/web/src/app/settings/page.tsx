import { OfflineSettings } from "@/components/offline-settings";
export const metadata = {
  title: "Offline & settings",
  robots: { index: false, follow: false },
  alternates: { canonical: "/settings" },
};
export default function SettingsPage() {
  return (
    <main id="main-content" className="page-shell workspace-page narrow-page">
      <p className="eyebrow">A little room to make it yours</p>
      <h1>Offline & settings.</h1>
      <OfflineSettings />
    </main>
  );
}
