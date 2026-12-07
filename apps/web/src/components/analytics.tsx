"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  analyticsAllowed,
  analyticsPath,
  analyticsPaths,
  fathomPath,
} from "@/lib/analytics-policy";
import { canonicalOrigin } from "@/lib/seo-policy";
const subscribe = () => () => undefined;
const privacySnapshot = () => analyticsAllowed(navigator);
const serverSnapshot = () => false;
export function Analytics({
  siteId,
  tracerkitKey,
}: {
  siteId?: string;
  tracerkitKey?: string;
}) {
  const allowed = useSyncExternalStore(
    subscribe,
    privacySnapshot,
    serverSnapshot,
  );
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
      fathomPath(window.location.pathname, window.location.search) !== path ||
      !analyticsAllowed(navigator)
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
  useEffect(() => {
    if (!allowed || !path) {
      sent.current = "";
      return;
    }
    track();
    const ready = (event: Event) => {
      if (
        event.target instanceof HTMLScriptElement &&
        event.target.src === "https://cdn.usefathom.com/script.js"
      )
        track();
    };
    document.addEventListener("load", ready, true);
    return () => document.removeEventListener("load", ready, true);
  }, [track, allowed, path]);
  if (!allowed || !siteId || !path) return null;
  if (tracerkitKey)
    return (
      <Script
        id="tracerkit"
        src="https://tracerkit.com/t.js"
        data-key={tracerkitKey}
        data-api="/api/analytics/tracerkit"
        data-include={analyticsPaths}
        data-capture="off"
        strategy="afterInteractive"
      />
    );
  return (
    <Script
      id="fathom"
      src="https://cdn.usefathom.com/script.js"
      data-site={siteId}
      data-auto="false"
      data-honor-dnt="true"
      data-included-domains={new URL(canonicalOrigin).hostname}
      strategy="afterInteractive"
      onReady={track}
    />
  );
}
