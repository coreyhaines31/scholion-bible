"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { analyticsPath } from "@/lib/analytics-policy";
import { canonicalOrigin } from "@/lib/seo-policy";
export function Analytics({ siteId }: { siteId?: string }) {
  const pathname = usePathname(),
    path = analyticsPath(pathname),
    sent = useRef("");
  const track = useCallback(() => {
    const fathom = (
      window as Window & {
        fathom?: {
          trackPageview: (options: { url: string; referrer: string }) => void;
        };
      }
    ).fathom;
    if (
      !siteId ||
      !path ||
      !fathom ||
      sent.current === path ||
      navigator.doNotTrack === "1"
    )
      return;
    let referrer = "";
    try {
      referrer = document.referrer ? new URL(document.referrer).origin : "";
    } catch {
      /* Invalid referrers are omitted. */
    }
    fathom.trackPageview({ url: `${canonicalOrigin}${path}`, referrer });
    sent.current = path;
  }, [siteId, path]);
  useEffect(track, [track]);
  if (!siteId || !path) return null;
  return (
    <Script
      id="fathom"
      src="https://cdn.usefathom.com/script.js"
      data-site={siteId}
      data-auto="false"
      data-honor-dnt="true"
      strategy="afterInteractive"
      onReady={track}
    />
  );
}
