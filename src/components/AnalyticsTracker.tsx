"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

interface AnalyticsTrackerProps {
  ga4MeasurementId?: string;
}

function getOrCreateSessionId(): string {
  try {
    let sid = sessionStorage.getItem("ozturk_sid");
    if (!sid) {
      sid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem("ozturk_sid", sid);
      sessionStorage.setItem("ozturk_start", String(Date.now()));
    }
    return sid;
  } catch {
    return `anon-${Date.now().toString(36)}`;
  }
}

function getReadableReferrer(): string {
  try {
    if (!document.referrer) return "Doğrudan";
    const url = new URL(document.referrer);
    if (url.hostname === window.location.hostname) return "Site İçi";
    if (url.hostname.includes("google.")) return "Google Arama";
    if (url.hostname.includes("instagram.")) return "Instagram";
    if (url.hostname.includes("facebook.")) return "Facebook";
    if (url.hostname.includes("whatsapp.") || url.hostname.includes("wa.me"))
      return "WhatsApp";
    return url.hostname;
  } catch {
    return "Doğrudan";
  }
}

function sendBeaconEvent(payload: Record<string, unknown>) {
  try {
    const body = JSON.stringify(payload);
    const sent =
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(
        "/api/analytics/track",
        new Blob([body], { type: "application/json" })
      );
    if (!sent) {
      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // ignore
  }
}

export function AnalyticsTracker({ ga4MeasurementId }: AnalyticsTrackerProps) {
  const pathname = usePathname();
  const lastTrackedRef = useRef("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/panel")) return;
    if (lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;

    const sessionId = getOrCreateSessionId();
    const startTs = Number(sessionStorage.getItem("ozturk_start") || Date.now());
    const durationSec = Math.round((Date.now() - startTs) / 1000);
    const isMobile = window.innerWidth < 768;

    sendBeaconEvent({
      type: "pageview",
      sessionId,
      path: pathname,
      referrer: getReadableReferrer(),
      device: isMobile ? "Mobil" : "Masaüstü",
      durationSec,
    });

    const gaWindow = window as unknown as {
      gtag?: (...args: unknown[]) => void;
    };
    if (ga4MeasurementId && typeof gaWindow.gtag === "function") {
      gaWindow.gtag("config", ga4MeasurementId, { page_path: pathname });
    }
  }, [pathname, ga4MeasurementId]);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/panel")) return;

    function handleExit() {
      const sessionId = getOrCreateSessionId();
      const startTs = Number(sessionStorage.getItem("ozturk_start") || Date.now());
      const durationSec = Math.round((Date.now() - startTs) / 1000);
      sendBeaconEvent({
        type: "exit",
        sessionId,
        path: window.location.pathname,
        durationSec,
      });
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        handleExit();
      }
    }

    window.addEventListener("pagehide", handleExit);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", handleExit);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);

  const rawGaId = ga4MeasurementId?.trim();
  const cleanGaId = rawGaId && /^G-[A-Z0-9]{4,20}$/i.test(rawGaId) ? rawGaId : "";
  if (!cleanGaId) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanGaId)}`}
        strategy="afterInteractive"
      />
      <Script id="ozturk-ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(cleanGaId)},{anonymize_ip:true});`}
      </Script>
    </>
  );
}
