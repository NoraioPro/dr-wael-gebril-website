// Static site generator for Dr. Wael Gebril's clinic website.
// No dependencies. Run:  node tools/build.mjs
//
// Output (committed, deploy as-is to any static host):
//   /index.html, /services/*.html, /privacy.html          (Arabic, default)
//   /en/index.html, /en/services/*.html, /en/privacy.html (English)
//   /404.html, /en.html (redirect), /sitemap.xml, /robots.txt, /site.webmanifest

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "../content/site.mjs";
import * as ar from "../content/ar.mjs";
import * as en from "../content/en.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// Cache-busting: a short content hash per asset, so a changed stylesheet is never served stale.
const hash = (rel) => createHash("sha256").update(readFileSync(join(ROOT, rel))).digest("hex").slice(0, 10);
const CSS_V = hash("css/styles.css");
const JS_V = hash("js/main.js");
const L = { ar, en };
const OTHER = { ar: "en", en: "ar" };

/* ------------------------------------------------------------------ guards */
function sameShape(a, b, path = "") {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) throw new Error(`Content mismatch (array length) at ${path}`);
    a.forEach((v, i) => sameShape(v, b[i], `${path}[${i}]`));
    return;
  }
  if (a && typeof a === "object") {
    const ka = Object.keys(a).sort().join();
    const kb = Object.keys(b ?? {}).sort().join();
    if (ka !== kb) throw new Error(`Content mismatch at ${path}: [${ka}] vs [${kb}]`);
    for (const k of Object.keys(a)) sameShape(a[k], b[k], `${path}.${k}`);
  }
}
const IGNORE_UI = ["locale", "lang", "dir"];
sameShape(ar.services, en.services, "services");
sameShape(
  Object.fromEntries(Object.entries(ar.ui).filter(([k]) => !IGNORE_UI.includes(k))),
  Object.fromEntries(Object.entries(en.ui).filter(([k]) => !IGNORE_UI.includes(k))),
  "ui"
);

/* ------------------------------------------------------------------ helpers */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

const ICONS = {
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5.2A8.5 8.5 0 1 1 21 11.5z"/><path d="M9.2 8.6c.3 2.6 2.4 4.9 5.2 5.8l1-1.2-1.7-.9-.8.7c-.9-.4-1.6-1.2-2-2l.7-.8-.8-1.8z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  scope: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6M8 11h6"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  stethoscope: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
  thyroid: '<path d="M12 13c-1.5 3-5.5 4-7.5 1.5S3 8 6.5 8c2.5 0 4 2 5.5 5z"/><path d="M12 13c1.5 3 5.5 4 7.5 1.5S21 8 17.5 8C15 8 13.500 10 12 13z"/><path d="M12 13v5"/>',
};
const ico = (name, cls = "") => `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const sprite = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${Object.entries(ICONS)
    .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`)
    .join("")}</defs></svg>`;

// Page registry -------------------------------------------------------------
const file = {
  home: (lang) => (lang === "ar" ? "index.html" : "en/index.html"),
  privacy: (lang) => (lang === "ar" ? "privacy.html" : "en/privacy.html"),
  service: (lang, slug) => (lang === "ar" ? `services/${slug}.html` : `en/services/${slug}.html`),
};
const abs = (f) => site.domain + "/" + f.replace(/index\.html$/, "");
// Link from one generated file to another (relative, directory-style for homes).
let absLinks = false; // the 404 page can be served from any path, so it needs root-absolute links
function href(from, to) {
  if (absLinks) return "/" + to.replace(/index\.html$/, "");
  let rel = posix.relative(posix.dirname(from), to);
  if (to.endsWith("index.html")) rel = rel.replace(/index\.html$/, "") || "./";
  return rel || posix.basename(to);
}
// Asset prefix for a page at `from` ("" at root, "../" one level down, ...).
const root = (from) => (absLinks ? "/" : "../".repeat(from.split("/").length - 1));

const waLink = (lang, text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text ?? L[lang].ui.contact.form.waIntro)}`;
const telLink = `tel:${site.phoneIntl}`;

/* --------------------------------------------------------------- structured data */
function clinicNodes(lang) {
  const u = L[lang].ui;
  return site.branches.map((b) => ({
    "@type": "MedicalClinic",
    "@id": `${site.domain}/#clinic-${b.id}`,
    name: `${u.siteName} — ${u.contact.branchNames[b.id]}`,
    url: site.domain + "/",
    image: `${site.domain}/img/og-image.jpg`,
    telephone: site.phoneIntl,
    hasMap: b.maps,
    address: { "@type": "PostalAddress", streetAddress: b.street[lang], addressLocality: b.locality[lang], addressRegion: lang === "ar" ? "القاهرة" : "Cairo", addressCountry: "EG" },
    ...(b.geo ? { geo: { "@type": "GeoCoordinates", latitude: b.geo.lat, longitude: b.geo.lng } } : {}),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: site.hours.days, opens: site.hours.opens, closes: site.hours.closes }],
    medicalSpecialty: ["Surgical", "Oncologic", "Gastroenterologic", "Endocrine"].map((s) => `https://schema.org/${s}`),
  }));
}
function physicianNode(lang) {
  const u = L[lang].ui;
  return {
    "@type": "Physician",
    "@id": `${site.domain}/#physician`,
    name: lang === "ar" ? "الدكتور وائل جبريل" : "Dr. Wael Gebril",
    jobTitle: u.tagline,
    image: `${site.domain}/img/og-image.jpg`,
    url: site.domain + "/",
    telephone: site.phoneIntl,
    medicalSpecialty: ["Surgical", "Oncologic", "Gastroenterologic", "Endocrine"].map((s) => `https://schema.org/${s}`),
    workLocation: site.branches.map((b) => ({ "@id": `${site.domain}/#clinic-${b.id}` })),
  };
}
const faqNode = (items) => ({ "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) });

/* ------------------------------------------------------------------ layout */
function layout({ lang, from, title, description, ogType = "website", noindex = false, alt = true, body, ld = [], rootAbs = false, current = "" }) {
  const u = L[lang].ui;
  const r = rootAbs ? "/" : root(from);
  const canonical = abs(from);
  const alternates = alt
    ? ["ar", "en"]
        .map((l) => {
          const t = pageKeyFor(from, l);
          return t ? `<link rel="alternate" hreflang="${l}" href="${abs(t)}">` : "";
        })
        .join("\n  ") + `\n  <link rel="alternate" hreflang="x-default" href="${abs(pageKeyFor(from, "ar"))}">`
    : "";
  const switchTo = alt ? pageKeyFor(from, OTHER[lang]) : file.home(OTHER[lang]);
  const homeHref = href(from, file.home(lang));
  const anchor = (id) => (current === "home" ? `#${id}` : `${homeHref}#${id}`);
  const navItems = [
    ["about", u.nav.about],
    ["services", u.nav.services],
    ["faq", u.nav.faq],
    ["contact", u.nav.contact],
  ];
  const nav = navItems.map(([id, label]) => `<li><a href="${anchor(id)}"${current === "service" && id === "services" ? ' aria-current="page"' : ""}>${esc(label)}</a></li>`).join("");
  const drawerLinks = [["home", u.nav.home, homeHref], ...navItems.map(([id, label]) => [id, label, anchor(id)])].map(([, label, h]) => `<a href="${h}">${esc(label)}</a>`).join("");
  const og = `${site.domain}/img/og-image.jpg`;

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${u.dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">
  <meta name="theme-color" content="#0b2545">
  <link rel="canonical" href="${canonical}">
  ${alternates}
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${esc(u.siteName)}">
  <meta property="og:locale" content="${u.locale}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${og}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${og}">
  <link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${r}favicon.ico" sizes="48x48">
  <link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
  <link rel="manifest" href="${r}site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap">
  <link rel="stylesheet" href="${r}css/styles.css?v=${CSS_V}">
  ${ld.length ? jsonLd({ "@context": "https://schema.org", "@graph": ld }) : ""}
</head>
<body>
${sprite()}
<a class="skip-link" href="#main">${esc(u.a11y.skip)}</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${homeHref}">
      <img class="brand-mark" src="${r}favicon.svg" alt="" width="44" height="44">
      <span class="brand-text"><span class="brand-name">${esc(u.siteName)}</span><span class="brand-sub">${esc(u.tagline)}</span></span>
    </a>
    <nav class="main-nav" aria-label="${esc(u.a11y.mainNav)}"><ul>${nav}</ul></nav>
    <div class="header-actions">
      <a class="lang-switch" href="${href(from, switchTo)}" hreflang="${OTHER[lang]}" lang="${OTHER[lang]}" aria-label="${esc(u.nav.switchAria)}">${ico("globe")}<span>${esc(u.nav.switchLabel)}</span></a>
      <a class="btn btn-wa btn-sm header-cta" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.nav.book)}</a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="drawer" aria-label="${esc(u.a11y.menu)}">${ico("menu", "icon-open")}${ico("close", "icon-close")}</button>
    </div>
  </div>
</header>
<div class="drawer" id="drawer">
  <div class="drawer-panel">
    ${drawerLinks}
    <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
    <a class="btn btn-outline" href="${telLink}">${ico("phone")}${esc(u.cta.call)} · ${site.phoneLocal}</a>
  </div>
</div>
<main id="main">
${body}
</main>
${footer({ lang, from, homeHref, anchor })}
<div class="action-bar">
  <a class="btn btn-outline" href="${telLink}">${ico("phone")}${esc(u.cta.callShort)}</a>
  <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.waShort)}</a>
</div>
<script src="${r}js/main.js?v=${JS_V}" defer></script>
</body>
</html>
`;
}

function footer({ lang, from, homeHref, anchor }) {
  const u = L[lang].ui;
  const svc = L[lang].services;
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand" href="${homeHref}"><img class="brand-mark" src="${root(from)}favicon.svg" alt="" width="44" height="44" loading="lazy"><span class="brand-text"><span class="brand-name">${esc(u.siteName)}</span><span class="brand-sub">${esc(u.tagline)}</span></span></a>
      <p>${esc(u.footer.about)}</p>
    </div>
    <div>
      <h2>${esc(u.footer.links)}</h2>
      <ul class="footer-links">
        <li><a href="${homeHref}">${esc(u.nav.home)}</a></li>
        <li><a href="${anchor("about")}">${esc(u.nav.about)}</a></li>
        <li><a href="${anchor("faq")}">${esc(u.nav.faq)}</a></li>
        <li><a href="${anchor("contact")}">${esc(u.nav.contact)}</a></li>
        <li><a href="${href(from, file.privacy(lang))}">${esc(u.footer.privacy)}</a></li>
      </ul>
    </div>
    <div>
      <h2>${esc(u.footer.services)}</h2>
      <ul class="footer-links">
        ${site.services.map((s) => `<li><a href="${href(from, file.service(lang, s.slug))}">${esc(svc[s.slug].title)}</a></li>`).join("\n        ")}
      </ul>
    </div>
    <div>
      <h2>${esc(u.footer.contact)}</h2>
      <ul class="footer-contact">
        <li>${ico("phone")}<a href="${telLink}" dir="ltr">${site.phoneLocal}</a></li>
        <li>${ico("whatsapp")}<a href="${waLink(lang)}" target="_blank" rel="noopener">${esc(u.cta.waShort)}</a></li>
        ${site.branches.map((b) => `<li>${ico("pin")}<a href="${b.maps}" target="_blank" rel="noopener">${esc(b.street[lang])}، ${esc(b.locality[lang])}</a></li>`.replace("،", lang === "ar" ? "،" : ",")).join("\n        ")}
      </ul>
    </div>
  </div>
  <div class="container footer-bottom">
    <p>${esc(u.footer.disclaimer)}</p>
    <div class="footer-bottom-row">
      <span>&copy; ${site.year} ${esc(u.siteName)}. ${esc(u.footer.rights)}</span>
      <a href="${href(from, file.privacy(lang))}">${esc(u.footer.privacy)}</a>
    </div>
  </div>
</footer>`;
}

// Map a generated file to its twin in the other language.
function pageKeyFor(from, lang) {
  if (from === "404.html") return file.home(lang);
  const m = from.match(/^(?:en\/)?services\/(.+)\.html$/);
  if (m) return file.service(lang, m[1]);
  if (/privacy\.html$/.test(from)) return file.privacy(lang);
  return file.home(lang);
}

/* ------------------------------------------------------------------ pages */
const sectionHead = (kicker, title, lead) => `<div class="section-head reveal"><span class="kicker">${esc(kicker)}</span><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ""}</div>`;

function faqList(items, withReveal = false) {
  return `<div class="faq${withReveal ? " reveal" : ""}">${items.map((i) => `<details><summary>${esc(i.q)}</summary><div class="answer"><p>${esc(i.a)}</p></div></details>`).join("")}</div>`;
}

function bookingForm(lang) {
  const u = L[lang].ui;
  const f = u.contact.form;
  const svc = L[lang].services;
  return `<div class="form-card reveal">
  <h3>${esc(f.title)}</h3>
  <p>${esc(f.lead)}</p>
  <form id="booking-form" novalidate data-wa="${site.whatsapp}" data-wa-intro="${esc(f.waIntro)}" data-err-required="${esc(f.errRequired)}" data-err-phone="${esc(f.errPhone)}">
    <div class="form-grid">
      <div class="field field-wide">
        <label for="f-name">${esc(f.name)}</label>
        <input id="f-name" name="name" type="text" autocomplete="name" required>
        <p class="field-error" role="alert"></p>
      </div>
      <div class="field">
        <label for="f-phone">${esc(f.phone)}</label>
        <input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="${esc(f.phoneHint)}" required>
        <p class="field-error" role="alert"></p>
      </div>
      <div class="field">
        <label for="f-branch">${esc(f.branch)}</label>
        <select id="f-branch" name="branch">${site.branches.map((b) => `<option value="${b.id}">${esc(u.contact.branchNames[b.id])}</option>`).join("")}</select>
      </div>
      <div class="field">
        <label for="f-service">${esc(f.service)}</label>
        <select id="f-service" name="service"><option value="">${esc(f.serviceDefault)}</option>${site.services.map((s) => `<option value="${s.slug}">${esc(svc[s.slug].title)}</option>`).join("")}</select>
      </div>
      <div class="field">
        <label for="f-date">${esc(f.date)} <span class="opt">${esc(f.optional)}</span></label>
        <input id="f-date" name="date" type="date">
      </div>
      <div class="field field-wide">
        <label for="f-message">${esc(f.message)} <span class="opt">${esc(f.optional)}</span></label>
        <textarea id="f-message" name="message" rows="3"></textarea>
      </div>
      <div class="field-wide">
        <button class="btn btn-wa btn-block" type="submit">${ico("whatsapp")}${esc(f.submit)}</button>
        <p class="form-note">${esc(f.note)}</p>
        <p class="form-status" role="status" tabindex="-1" hidden>${esc(f.success)}</p>
      </div>
    </div>
  </form>
</div>`;
}

function ctaBand(lang, from) {
  const u = L[lang].ui;
  return `<section class="cta-band" aria-label="${esc(u.band.title)}">
  <div class="container cta-inner">
    <div><h2>${esc(u.band.title)}</h2><p>${esc(u.band.p)}</p></div>
    <div class="cta-actions">
      <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
      <a class="btn btn-light" href="${telLink}">${ico("phone")}${esc(u.cta.call)}</a>
    </div>
  </div>
</section>`;
}

function homePage(lang) {
  const u = L[lang].ui;
  const svc = L[lang].services;
  const from = file.home(lang);
  const r = root(from);

  const hero = `<section class="hero" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">${esc(u.hero.eyebrow)}</p>
      <h1 id="hero-title">${esc(u.hero.h1)}<span>${esc(u.hero.h1sub)}</span></h1>
      <p class="hero-lead">${esc(u.hero.lead)}</p>
      <div class="hero-actions">
        <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
        <a class="btn btn-light" href="${telLink}">${ico("phone")}${esc(u.cta.call)}</a>
      </div>
      <ul class="hero-chips">${u.hero.chips.map((c) => `<li>${ico("check")}${esc(c)}</li>`).join("")}</ul>
    </div>
    <div class="hero-photo">
      <img src="${r}img/hero-750.webp" srcset="${r}img/hero-480.webp 480w, ${r}img/hero-750.webp 750w" sizes="(min-width: 880px) 420px, 90vw" width="750" height="1125" alt="${esc(u.hero.alt)}" fetchpriority="high" decoding="async">
    </div>
  </div>
</section>`;

  const trust = `<section class="trust" aria-label="${esc(u.siteName)}"><div class="container"><ul class="trust-grid">${u.trust
    .map((t) => `<li class="trust-item">${ico(t.icon)}<div><strong>${esc(t.t)}</strong><span>${esc(t.s)}</span></div></li>`)
    .join("")}</ul></div></section>`;

  const about = `<section class="section" id="about" aria-labelledby="about-title">
  <div class="container about-grid">
    <div class="about-photo reveal">
      <img src="${r}img/about-853.webp" srcset="${r}img/about-480.webp 480w, ${r}img/about-853.webp 853w" sizes="(min-width: 880px) 440px, 90vw" width="853" height="1280" alt="${esc(u.about.alt)}" loading="lazy" decoding="async">
      <div class="about-badge">${ico("award")}<div><strong>${esc(u.about.badge.t)}</strong><span>${esc(u.about.badge.s)}</span></div></div>
    </div>
    <div class="about-copy reveal">
      <span class="kicker">${esc(u.about.kicker)}</span>
      <h2 id="about-title">${esc(u.about.title)}</h2>
      ${u.about.p.map((p) => `<p>${esc(p)}</p>`).join("")}
      <ul class="check-list">${u.about.bullets.map((b) => `<li>${ico("check")}<span>${esc(b)}</span></li>`).join("")}</ul>
      <a class="btn" href="#contact">${esc(u.about.cta)}</a>
    </div>
  </div>
</section>`;

  const services = `<section class="section section-alt" id="services" aria-labelledby="services-title">
  <div class="container">
    ${sectionHead(u.services.kicker, u.services.title, u.services.lead).replace("<h2>", '<h2 id="services-title">')}
    <div class="card-grid">${site.services
      .map(
        (s) => `<article class="card reveal">
      <div class="card-icon">${ico(s.icon)}</div>
      <h3>${esc(svc[s.slug].title)}</h3>
      <p>${esc(svc[s.slug].short)}</p>
      <a class="link-arrow" href="${href(from, file.service(lang, s.slug))}">${esc(u.cta.more)}${ico("arrow")}<span class="visually-hidden"> — ${esc(svc[s.slug].title)}</span></a>
    </article>`
      )
      .join("\n    ")}</div>
  </div>
</section>`;

  const process = `<section class="section section-dark" aria-labelledby="process-title">
  <div class="container">
    ${sectionHead(u.process.kicker, u.process.title, u.process.lead).replace("<h2>", '<h2 id="process-title">')}
    <ol class="steps">${u.process.steps.map((s) => `<li class="step reveal"><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p></li>`).join("")}</ol>
  </div>
</section>`;

  const why = `<section class="section" aria-labelledby="why-title">
  <div class="container">
    ${sectionHead(u.why.kicker, u.why.title).replace("<h2>", '<h2 id="why-title">')}
    <div class="feature-grid">${u.why.items.map((f) => `<div class="feature reveal"><div class="card-icon">${ico(f.icon)}</div><h3>${esc(f.t)}</h3><p>${esc(f.p)}</p></div>`).join("")}</div>
  </div>
</section>`;

  const faq = `<section class="section section-alt" id="faq" aria-labelledby="faq-title">
  <div class="container">
    ${sectionHead(u.faq.kicker, u.faq.title).replace("<h2>", '<h2 id="faq-title">')}
    ${faqList(u.faq.items, true)}
  </div>
</section>`;

  const contact = `<section class="section" id="contact" aria-labelledby="contact-title">
  <div class="container">
    ${sectionHead(u.contact.kicker, u.contact.title, u.contact.lead).replace("<h2>", '<h2 id="contact-title">')}
    <div class="contact-grid">
      <div class="branch-list">
        ${site.branches
          .map(
            (b) => `<div class="branch reveal">
          <h3>${ico("pin")}${esc(u.contact.branchNames[b.id])}</h3>
          <address>${esc(b.street[lang])}${lang === "ar" ? "، " : ", "}${esc(b.locality[lang])}</address>
          <div class="contact-quick">
            <a class="btn btn-outline btn-sm" href="${b.maps}" target="_blank" rel="noopener">${ico("pin")}${esc(u.cta.map)}</a>
          </div>
        </div>`
          )
          .join("\n        ")}
        <div class="hours reveal">${ico("clock")}<div><strong>${esc(u.contact.hoursTitle)}: ${esc(u.contact.hoursValue)}</strong><span>${esc(u.contact.hoursNote)}</span></div></div>
        <div class="contact-quick reveal">
          <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
          <a class="btn btn-outline" href="${telLink}">${ico("phone")}<span dir="ltr">${site.phoneLocal}</span></a>
        </div>
      </div>
      ${bookingForm(lang)}
    </div>
  </div>
</section>`;

  const ld = [
    ...clinicNodes(lang),
    physicianNode(lang),
    { "@type": "WebSite", "@id": `${site.domain}/#website`, url: site.domain + "/", name: u.siteName, inLanguage: lang },
    faqNode(u.faq.items),
  ];

  return layout({
    lang,
    from,
    title: u.home.title,
    description: u.home.description,
    current: "home",
    ld,
    body: [hero, trust, about, services, process, why, faq, contact, ctaBand(lang, from)].join("\n"),
  });
}

function calloutHtml(c) {
  if (!c) return "";
  const warn = c.type === "warning";
  return `<div class="callout${warn ? " is-warning" : ""}" role="note">${ico(warn ? "alert" : "info")}<p>${esc(c.text)}</p></div>`;
}

function servicePage(lang, slug) {
  const u = L[lang].ui;
  const s = L[lang].services[slug];
  const meta = site.services.find((x) => x.slug === slug);
  const from = file.service(lang, slug);
  const homeHref = href(from, file.home(lang));

  const crumbs = [
    [u.svc.crumbHome, homeHref],
    [u.svc.crumbServices, `${homeHref}#services`],
    [s.title, null],
  ];
  const hero = `<section class="page-hero">
  <div class="container page-hero-inner">
    <nav aria-label="${esc(u.a11y.breadcrumb)}"><ol class="breadcrumb">${crumbs.map(([t, h]) => `<li>${h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join("")}</ol></nav>
    <h1>${esc(s.title)}</h1>
    <p class="lead">${esc(s.lead)}</p>
    <div class="hero-actions">
      <a class="btn btn-wa" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
      <a class="btn btn-light" href="${telLink}">${ico("phone")}${esc(u.cta.call)}</a>
    </div>
  </div>
</section>`;

  const sections = s.sections
    .map((sec) => {
      let h = `<h2>${esc(sec.h)}</h2>`;
      if (sec.p) h += `<p>${esc(sec.p)}</p>`;
      if (sec.items) h += `<ul>${sec.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
      if (sec.cards) h += `<div class="proc-grid">${sec.cards.map((c) => `<div class="proc"><h3>${esc(c.h)}</h3><p>${esc(c.p)}</p></div>`).join("")}</div>`;
      if (sec.after) h += `<p>${esc(sec.after)}</p>`;
      h += calloutHtml(sec.callout);
      return h;
    })
    .join("\n");

  const article = `<article class="prose">
  ${s.intro.map((p) => `<p>${esc(p)}</p>`).join("")}
  <h2>${esc(u.svc.consult)}</h2>
  <ul>${s.consult.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
  ${sections}
  <h2>${esc(u.svc.faqTitle)}</h2>
  ${faqList(s.faq)}
  <div class="callout" role="note">${ico("info")}<p>${esc(u.svc.note)}</p></div>
</article>`;

  const sidebar = `<aside class="sidebar">
  <div class="widget widget-cta">
    <h2>${esc(s.ctaTitle)}</h2>
    <p>${esc(u.svc.ctaText)}</p>
    <a class="btn btn-wa btn-block" href="${waLink(lang)}" target="_blank" rel="noopener">${ico("whatsapp")}${esc(u.cta.wa)}</a>
    <a class="btn btn-light btn-block" href="${telLink}">${ico("phone")}<span dir="ltr">${site.phoneLocal}</span></a>
  </div>
  <div class="widget">
    <h2>${esc(u.svc.sidebarTitle)}</h2>
    <ul class="widget-links">${site.services.map((x) => `<li><a href="${href(from, file.service(lang, x.slug))}"${x.slug === slug ? ' aria-current="page"' : ""}>${esc(L[lang].services[x.slug].title)}</a></li>`).join("")}</ul>
  </div>
</aside>`;

  const ld = [
    {
      "@type": "MedicalWebPage",
      "@id": `${abs(from)}#page`,
      url: abs(from),
      name: s.metaTitle,
      description: s.metaDesc,
      inLanguage: lang,
      about: { "@type": "MedicalSpecialty", name: s.title },
      author: { "@id": `${site.domain}/#physician` },
    },
    physicianNode(lang),
    ...clinicNodes(lang),
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: u.svc.crumbHome, item: abs(file.home(lang)) },
        { "@type": "ListItem", position: 2, name: s.title, item: abs(from) },
      ],
    },
    faqNode(s.faq),
  ];

  return layout({
    lang,
    from,
    title: s.metaTitle,
    description: s.metaDesc,
    current: "service",
    ld,
    body: `${hero}\n<div class="container page-layout">\n${article}\n${sidebar}\n</div>\n${ctaBand(lang, from)}`,
  });
}

function privacyPage(lang) {
  const u = L[lang].ui;
  const from = file.privacy(lang);
  const body = `<div class="container legal">
  <h1>${esc(u.privacy.title)}</h1>
  <p>${esc(u.privacy.updated)}: ${site.buildDate}</p>
  ${u.privacy.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("")}
</div>`;
  return layout({ lang, from, title: `${u.privacy.title} | ${u.siteName}`, description: u.privacy.description, body });
}

function notFoundPage() {
  const from = "404.html";
  const a = ar.ui;
  const e = en.ui;
  const body = `<div class="container notfound">
  <div>
    <div class="code" aria-hidden="true">404</div>
    <h1>${esc(a.notFound.title)}</h1>
    <p>${esc(a.notFound.p)}</p>
    <p><a class="btn" href="/">${esc(a.notFound.home)}</a></p>
    <div lang="en" dir="ltr" style="margin-top:2rem"><h2>${esc(e.notFound.title)}</h2><p>${esc(e.notFound.p)} <a href="/en/">${esc(e.notFound.home)}</a></p></div>
  </div>
</div>`;
  return layout({ lang: "ar", from, title: `${a.notFound.title} | ${a.siteName}`, description: a.notFound.p, noindex: true, alt: false, rootAbs: true, body });
}

/* ------------------------------------------------------------------ write */
const written = [];
function write(rel, content) {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  written.push(rel);
}

for (const lang of ["ar", "en"]) {
  write(file.home(lang), homePage(lang));
  write(file.privacy(lang), privacyPage(lang));
  for (const s of site.services) write(file.service(lang, s.slug), servicePage(lang, s.slug));
}
absLinks = true;
write("404.html", notFoundPage());
absLinks = false;

// Legacy URL: /en.html -> /en/
write(
  "en.html",
  `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(en.ui.siteName)}</title>
<meta http-equiv="refresh" content="0; url=en/"><link rel="canonical" href="${site.domain}/en/"><meta name="robots" content="noindex">
</head><body><p><a href="en/">${esc(en.ui.siteName)}</a></p></body></html>
`
);

// sitemap with hreflang alternates
const urls = [];
const add = (arFile, enFile, priority, freq) => urls.push({ arFile, enFile, priority, freq });
add(file.home("ar"), file.home("en"), "1.0", "monthly");
for (const s of site.services) add(file.service("ar", s.slug), file.service("en", s.slug), "0.8", "monthly");
add(file.privacy("ar"), file.privacy("en"), "0.3", "yearly");
const entry = (self, ar_, en_, pr, fr) => `  <url>
    <loc>${abs(self)}</loc>
    <lastmod>${site.buildDate}</lastmod>
    <changefreq>${fr}</changefreq>
    <priority>${pr}</priority>
    <xhtml:link rel="alternate" hreflang="ar" href="${abs(ar_)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${abs(en_)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(ar_)}"/>
  </url>`;
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap((u) => [entry(u.arFile, u.arFile, u.priority, u.freq), entry(u.enFile, u.arFile, u.priority, u.freq)]).join("\n")}
</urlset>
`
);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.domain}/sitemap.xml\n`);
write(
  "site.webmanifest",
  JSON.stringify(
    {
      name: ar.ui.siteName,
      short_name: ar.ui.siteShort,
      lang: "ar",
      dir: "rtl",
      start_url: "/",
      display: "browser",
      background_color: "#f5f8fb",
      theme_color: "#0b2545",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2
  ) + "\n"
);

console.log(`Built ${written.length} files:`);
written.forEach((f) => console.log("  " + f));
