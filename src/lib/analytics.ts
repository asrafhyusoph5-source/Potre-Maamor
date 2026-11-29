export type AnalyticsEventName =
  | 'story_read'
  | 'shop_click'
  | 'add_to_cart'
  | 'checkout_start'
  | 'quiz_complete'
  | 'newsletter_signup'
  | 'guide_download';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function trackEvent(event: AnalyticsEventName, payload: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    timestamp: new Date().toISOString(),
    ...payload,
  });
}

export function updateSeoMeta({
  title,
  description,
  schema,
}: {
  title: string;
  description: string;
  schema?: Record<string, unknown>;
}) {
  if (typeof document === 'undefined') return;
  document.title = title;

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);

  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);

  const existingDynamic = document.getElementById('potre-dynamic-ldjson');
  if (existingDynamic) {
    existingDynamic.remove();
  }

  if (schema) {
    const script = document.createElement('script');
    script.id = 'potre-dynamic-ldjson';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
}
