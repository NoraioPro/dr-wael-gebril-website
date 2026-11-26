// Single source of truth for facts used on every page.
// Edit here, then run:  node tools/build.mjs

export const site = {
  domain: "https://www.drwaelgebril.com",
  phoneLocal: "01207201000",
  phoneIntl: "+201207201000",
  whatsapp: "201207201000", // digits only, country code first (wa.me format)
  hours: { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "16:00", closes: "21:00" },
  branches: [
    {
      id: "nasr",
      maps: "https://maps.google.com/?cid=6505913480617502923&entry=gps",
      geo: { lat: 30.0626, lng: 31.3418 },
      locality: { ar: "مدينة نصر", en: "Nasr City" },
      street: { ar: "52 شارع الطيران", en: "52 El-Tayaran St." },
    },
    {
      id: "tagamoa",
      maps: "https://maps.google.com/?cid=6718354190977657551&entry=gps",
      locality: { ar: "التجمع الخامس، القاهرة الجديدة", en: "Fifth Settlement, New Cairo" },
      street: { ar: "هيلث كير سيتي", en: "Health Care City" },
    },
  ],
  // Order here is the order shown on the site.
  services: [
    { slug: "laparoscopy", icon: "scope" },
    { slug: "oncology", icon: "target" },
    { slug: "liver-gallbladder", icon: "droplet" },
    { slug: "general-surgery", icon: "stethoscope" },
    { slug: "thyroid", icon: "thyroid" },
  ],
  buildDate: new Date().toISOString().slice(0, 10),
  year: new Date().getFullYear(),
};
