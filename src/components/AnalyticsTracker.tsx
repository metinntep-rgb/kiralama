"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  classifyLeadHref,
  sanitizeGa4Id,
  sanitizeGoogleAdsId,
  sanitizeGoogleAdsSendTo,
} from "@/lib/analytics-tags";

interface AnalyticsTrackerProps {
  ga4MeasurementId?: string;
  googleAdsId?: string;
  googleAdsWhatsappSendTo?: string;
  googleAdsPhoneSendTo?: string;
}

type GtagWindow = Window & {
  gtag?: (...args: unknown[]) => void;
};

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

export function AnalyticsTracker({
  ga4MeasurementId,
  googleAdsId,
  googleAdsWhatsappSendTo,
  googleAdsPhoneSendTo,
}: AnalyticsTrackerProps) {
  const pathname = usePathname();
  const lastTrackedRef = useRef("");
  const lastLeadClickRef = useRef<{ type: string; ts: number }>({
    type: "",
    ts: 0,
  });

  const cleanGaId = sanitizeGa4Id(ga4MeasurementId);
  const cleanAdsId = sanitizeGoogleAdsId(googleAdsId);
  const cleanWhatsappSendTo = sanitizeGoogleAdsSendTo(googleAdsWhatsappSendTo);
  const cleanPhoneSendTo = sanitizeGoogleAdsSendTo(googleAdsPhoneSendTo);
  const primaryTagId = cleanGaId || cleanAdsId;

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

    const gaWindow = window as unknown as GtagWindow;
    if (cleanGaId && typeof gaWindow.gtag === "function") {
      gaWindow.gtag("config", cleanGaId, { page_path: pathname });
    }
  }, [pathname, cleanGaId]);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/panel")) return;

    function handleLeadClick(e: MouseEvent) {
      const target = e.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const leadType = classifyLeadHref(anchor.getAttribute("href"));
      if (!leadType) return;

      const now = Date.now();
      if (
        lastLeadClickRef.current.type === leadType &&
        now - lastLeadClickRef.current.ts < 1500
      ) {
        return;
      }
      lastLeadClickRef.current = { type: leadType, ts: now };

      const gaWindow = window as unknown as GtagWindow;
      if (typeof gaWindow.gtag !== "function") return;

      const label =
        anchor.getAttribute("aria-label")?.trim() ||
        anchor.textContent?.trim().slice(0, 80) ||
        leadType;

      if (cleanGaId) {
        gaWindow.gtag(
          "event",
          leadType === "whatsapp" ? "whatsapp_click" : "phone_call_click",
          {
            event_category: "lead",
            event_label: label,
            page_path: pathname,
            transport_type: "beacon",
          }
        );
        gaWindow.gtag("event", "generate_lead", {
          method: leadType,
          page_path: pathname,
          transport_type: "beacon",
        });
      }

      const sendTo =
        leadType === "whatsapp" ? cleanWhatsappSendTo : cleanPhoneSendTo;
      if (sendTo) {
        gaWindow.gtag("event", "conversion", {
          send_to: sendTo,
          transport_type: "beacon",
        });
      }
    }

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

    document.addEventListener("click", handleLeadClick, true);
    window.addEventListener("pagehide", handleExit);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("click", handleLeadClick, true);
      window.removeEventListener("pagehide", handleExit);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname, cleanGaId, cleanWhatsappSendTo, cleanPhoneSendTo]);

  if (!primaryTagId) return null;

  const configCalls: string[] = [];
  if (cleanGaId) {
    configCalls.push(
      `gtag('config',${JSON.stringify(cleanGaId)},{anonymize_ip:true});`
    );
  }
  if (cleanAdsId) {
    configCalls.push(`gtag('config',${JSON.stringify(cleanAdsId)});`);
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryTagId)}`}
        strategy="afterInteractive"
      />
      <Script id="ozturk-gtag-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${configCalls.join("")}`}
      </Script>
    </>
  );
}
