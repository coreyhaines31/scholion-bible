import type { Metadata } from "next";
import "./globals.css";
import "./workspace.css";
import "./study.css";
import { OfflineRegistration } from "@/components/offline-registration";
import { AppShell } from "@/components/shell";
import { appearanceScript } from "@/components/appearance";
import { Analytics } from "@/components/analytics";
import { configuredAnalytics } from "@/lib/analytics-policy";
import { managedAnalytics } from "@/lib/managed-analytics";
export const metadata: Metadata = {
  metadataBase: new URL("https://scholionbible.com"),
  title: {
    default: "Scholion Bible — A closer reading.",
    template: "%s | Scholion Bible",
  },
  description:
    "A free, open study Bible with original words, commentary, cross-references, maps, art, and reading plans.",
  robots: { index: false, follow: false },
  verification: {
    google: "IhUnjFom0QP1XZOwRQuw6UcxaaVJ12y0elEpAQZXQtA",
  },
  icons: {
    icon: {
      url: "/brand/colophon-1/favicon.svg",
      type: "image/svg+xml",
      sizes: "any",
    },
    shortcut: "/brand/colophon-1/favicon.ico",
    apple: "/brand/colophon-1/apple-touch-icon.png",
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
        <Analytics
          siteId={configuredAnalytics(process.env)}
          tracerkitKey={managedAnalytics(process.env)?.tracerkit}
        />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
