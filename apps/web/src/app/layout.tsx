import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Scholion Bible", description: "A free, open study Bible. A closer reading." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
