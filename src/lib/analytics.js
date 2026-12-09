/**
 * Optional Google Analytics 4 (GA4) helper for The Syvorah Ventures.
 * Remains completely inactive (zero scripts or network calls) unless
 * VITE_GA_MEASUREMENT_ID is explicitly provided in environment config.
 * Never transmits passwords, form inputs, emails, or personal identifiers.
 */
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() || '';

let gaInitialized = false;

function ensureGtag() {
  if (!GA_ID || typeof window === 'undefined' || gaInitialized) return;
  gaInitialized = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, {
    send_page_view: false,
    anonymize_ip: true
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

export function trackPageView(pagePath, pageTitle) {
  if (!GA_ID || typeof window === 'undefined') return;
  ensureGtag();
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: pageTitle
    });
  }
}

export function trackSeoEvent(eventName, params = {}) {
  if (!GA_ID || typeof window === 'undefined') return;
  ensureGtag();
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}
