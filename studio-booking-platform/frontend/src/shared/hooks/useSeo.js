import { useEffect } from 'react';

const SITE = 'Studio Booking';

function setMeta(selector, attr, value) {
  if (!value) return null;
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement('meta');
    const [, key, name] = selector.match(/\[(\w+)="([^"]+)"\]/) || [];
    if (key && name) tag.setAttribute(key, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute(attr, value);
  return tag;
}

function setLink(rel, href) {
  if (!href) return;
  let tag = document.head.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement('link');
    tag.setAttribute('rel', rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute('href', href);
}

/**
 * Per-route title, description, canonical, social cards and optional JSON-LD.
 *
 * This is client-side metadata. Google renders JavaScript and will pick it up,
 * but other crawlers and link unfurlers read the raw HTML and will only ever
 * see index.html. Prerendering or SSR is the real fix before launch.
 */
export function useSeo({ title, description, image, jsonLd, noIndex = false } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : SITE;
    document.title = fullTitle;

    // Filter parameters are kept: a belt or shoot-type search is its own
    // landing page, not a duplicate of the bare /studios list.
    const url = window.location.origin + window.location.pathname + window.location.search;
    const absoluteImage = image ? new URL(image, window.location.origin).href : undefined;

    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[property="og:site_name"]', 'content', SITE);
    setMeta('meta[property="og:image"]', 'content', absoluteImage);
    setMeta('meta[name="twitter:card"]', 'content', absoluteImage ? 'summary_large_image' : 'summary');
    setMeta('meta[name="twitter:title"]', 'content', fullTitle);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', absoluteImage);
    setMeta('meta[name="robots"]', 'content', noIndex ? 'noindex,nofollow' : 'index,follow');
    setLink('canonical', url);

    let script;
    if (jsonLd) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => script?.remove();
  }, [title, description, image, noIndex, JSON.stringify(jsonLd)]);
}
