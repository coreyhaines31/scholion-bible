import type { Metadata } from "next";
import "./globals.css";
import "./workspace.css";
import { OfflineRegistration } from "@/components/offline-registration";
import { AppShell } from "@/components/shell";
import { appearanceScript } from "@/components/appearance";
import { Analytics } from "@/components/analytics";
import { configuredAnalytics } from "@/lib/analytics-policy";
export const metadata: Metadata = {
  metadataBase: new URL("https://scholionbible.com"),
  title: {
    default: "Scholion Bible — A closer reading.",
    template: "%s | Scholion Bible",
  },
  description:
    "A free, open study Bible with original words, commentary, cross-references, maps, art, and reading plans.",
  robots: { index: false, follow: false },
  icons: {
    icon: {
      url: "/brand/favicon.svg?v=colophon-1",
      type: "image/svg+xml",
      sizes: "any",
    },
    shortcut: "/brand/favicon.ico?v=colophon-1",
    apple: "/brand/apple-touch-icon.png?v=colophon-1",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body>
        <OfflineRegistration />
        <Analytics siteId={configuredAnalytics(process.env)} />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
