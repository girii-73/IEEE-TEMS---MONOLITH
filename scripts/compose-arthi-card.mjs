import fs from "node:fs";
import sharp from "sharp";

const W = 640;
const H = 900;
const PHOTO_SIZE = 420;

const THEMES = {
  dark: {
    outFront: "public/speakers/arthi-front.png",
    outBack: "public/speakers/arthi-back.svg",
    bgTop: "#0d1a2a",
    bgBottom: "#08121f",
    accent: "#7dd3fc",
    badgeFill: "rgba(14, 116, 144, 0.35)",
    badgeText: "#e0f2fe",
    name: "#ffffff",
    role: "#e0f2fe",
    mute: "#b6d4ea",
    body: "#e2f0fa",
  },
  light: {
    outFront: "public/speakers/arthi-front-light.png",
    outBack: "public/speakers/arthi-back-light.svg",
    bgTop: "#f3f9fd",
    bgBottom: "#e5f2fb",
    accent: "#00629b",
    badgeFill: "rgba(0, 98, 155, 0.12)",
    badgeText: "#00629b",
    name: "#0b1f33",
    role: "#1e3a54",
    mute: "#355872",
    body: "#1e3a54",
  },
};

const SRC = "public/speakers/arthi.jpg";
const srcMeta = await sharp(SRC).metadata();
const cropSize = Math.min(srcMeta.width ?? 600, srcMeta.height ?? 600);

const photoBuf = await sharp(SRC)
  .extract({ left: 0, top: 0, width: cropSize, height: cropSize })
  .resize(PHOTO_SIZE, PHOTO_SIZE, { fit: "cover" })
  .png()
  .toBuffer();

const circle = Buffer.from(
  `<svg width="${PHOTO_SIZE}" height="${PHOTO_SIZE}"><circle cx="${PHOTO_SIZE / 2}" cy="${PHOTO_SIZE / 2}" r="${PHOTO_SIZE / 2}" fill="white"/></svg>`,
);

const roundPhoto = await sharp(photoBuf)
  .composite([{ input: circle, blend: "dest-in" }])
  .png()
  .toBuffer();

for (const theme of Object.values(THEMES)) {
  const frontSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.bgTop}"/>
      <stop offset="100%" stop-color="${theme.bgBottom}"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" rx="48" fill="url(#bg)"/>
  <circle cx="320" cy="290" r="218" fill="none" stroke="${theme.accent}" stroke-width="5" opacity="0.95"/>
  <rect x="206" y="546" width="228" height="38" rx="19" fill="${theme.badgeFill}" stroke="${theme.accent}" stroke-opacity="0.85"/>
  <text x="320" y="572" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="3" fill="${theme.badgeText}">SPEAKER · DAY 1</text>
  <text x="320" y="640" text-anchor="middle" font-family="Arial, sans-serif" font-size="42" font-weight="700" fill="${theme.name}">Arthi</text>
  <text x="320" y="686" text-anchor="middle" font-family="Arial, sans-serif" font-size="23" font-weight="600" fill="${theme.role}">Product Support Engineer, Saama</text>
  <text x="320" y="770" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="600" fill="${theme.mute}">MONOLITH · Management Summit</text>
</svg>`);

  await sharp(frontSvg)
    .composite([{ input: roundPhoto, top: 80, left: 110 }])
    .png()
    .toFile(theme.outFront);

  const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="900" viewBox="0 0 640 900" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="640" y2="900" gradientUnits="userSpaceOnUse">
      <stop stop-color="${theme.bgBottom}"/>
      <stop offset="1" stop-color="${theme.bgTop}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="900" rx="48" fill="url(#bg)"/>
  <rect x="56" y="72" width="528" height="5" rx="2.5" fill="${theme.accent}"/>
  <text x="56" y="124" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="4" fill="${theme.accent}">SPEAKER · DAY 1</text>
  <text x="56" y="176" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700" fill="${theme.name}">Arthi</text>
  <text x="56" y="226" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="${theme.accent}">ABOUT THE SPEAKER</text>
  <text x="56" y="262" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">Product Support Engineer</text>
  <text x="56" y="300" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">at Saama.</text>
  <text x="56" y="360" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">Lead, She Builds Chennai.</text>
  <text x="56" y="420" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">Speaking at the Management</text>
  <text x="56" y="458" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">Summit, 22 December 2026.</text>
</svg>
`;

  fs.writeFileSync(theme.outBack, backSvg, "utf8");
  console.log("wrote", theme.outFront, "and", theme.outBack);
}
