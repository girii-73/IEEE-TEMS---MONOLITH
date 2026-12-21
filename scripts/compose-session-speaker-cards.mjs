import fs from "node:fs";
import sharp from "sharp";

const W = 640;
const H = 900;
const PHOTO_SIZE = 420;

const THEMES = {
  dark: {
    suffix: "",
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
    suffix: "-light",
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

const SPEAKERS = [
  {
    slug: "vinith",
    photo: "public/speakers/vinith-aswath.jpg",
    badge: "SPEAKER TALK",
    name: "Vinith Aswath",
    nameSize: 42,
    role: "Tech Lead, Walmart Global Tech",
    footer: "MONOLITH · Speaker Talk",
    back: [
      "Tech Lead & Senior SW Engineer",
      "at Walmart Global Tech.",
      "",
      "Speaker & Tech Mentor.",
      "",
      "Session: \u201CVibeCoding your",
      "Startup\u201D, 1:25 PM \u2013 2:10 PM.",
      "",
      "Enterprise Architectures,",
      "Agentic Workflows & LLM",
      "Orchestration.",
    ],
  },
  {
    slug: "veva",
    photo: "public/speakers/veva-vanniyarajan.jpg",
    badge: "SPEAKER SESSION 2",
    name: "Venkateshwaran (Veva) Vanniyarajan",
    nameSize: 27,
    role: "Founder, Madras Marketers",
    footer: "MONOLITH · Speaker Session 2",
    back: [
      "Founder at Madras Marketers.",
      "",
      "Founder at Salt Cookies and",
      "Startup Atti.",
      "",
      "Session: \u201CBuilding Markets\u201D,",
      "11:35 AM \u2013 12:05 PM.",
      "",
      "Brand naming & architecture",
      "expert. Brand & startup",
      "consultant.",
    ],
  },
];

function escapeXml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const circle = Buffer.from(
  `<svg width="${PHOTO_SIZE}" height="${PHOTO_SIZE}"><circle cx="${PHOTO_SIZE / 2}" cy="${PHOTO_SIZE / 2}" r="${PHOTO_SIZE / 2}" fill="white"/></svg>`,
);

for (const speaker of SPEAKERS) {
  const roundPhoto = await sharp(speaker.photo)
    .resize(PHOTO_SIZE, PHOTO_SIZE, { fit: "cover" })
    .composite([{ input: circle, blend: "dest-in" }])
    .png()
    .toBuffer();

  const badgeWidth = Math.max(188, speaker.badge.length * 14 + 40);
  const badgeX = 320 - badgeWidth / 2;

  for (const theme of Object.values(THEMES)) {
    const outFront = `public/speakers/${speaker.slug}-front${theme.suffix}.png`;
    const outBack = `public/speakers/${speaker.slug}-back${theme.suffix}.svg`;

    const frontSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.bgTop}"/>
      <stop offset="100%" stop-color="${theme.bgBottom}"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" rx="48" fill="url(#bg)"/>
  <circle cx="320" cy="290" r="218" fill="none" stroke="${theme.accent}" stroke-width="5" opacity="0.95"/>
  <rect x="${badgeX}" y="546" width="${badgeWidth}" height="38" rx="19" fill="${theme.badgeFill}" stroke="${theme.accent}" stroke-opacity="0.85"/>
  <text x="320" y="572" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="3" fill="${theme.badgeText}">${escapeXml(speaker.badge)}</text>
  <text x="320" y="640" text-anchor="middle" font-family="Arial, sans-serif" font-size="${speaker.nameSize}" font-weight="700" fill="${theme.name}">${escapeXml(speaker.name)}</text>
  <text x="320" y="686" text-anchor="middle" font-family="Arial, sans-serif" font-size="23" font-weight="600" fill="${theme.role}">${escapeXml(speaker.role)}</text>
  <text x="320" y="770" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="600" fill="${theme.mute}">${escapeXml(speaker.footer)}</text>
</svg>`);

    await sharp(frontSvg)
      .composite([{ input: roundPhoto, top: 80, left: 110 }])
      .png()
      .toFile(outFront);

    let y = 262;
    const bodySvg = speaker.back
      .map((line) => {
        const el = line
          ? `  <text x="56" y="${y}" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="500" fill="${theme.body}">${escapeXml(line)}</text>`
          : "";
        y += line ? 38 : 22;
        return el;
      })
      .filter(Boolean)
      .join("\n");

    // Long names wrap onto two lines on the back of the card.
    const nameLines =
      speaker.name.length > 20
        ? [speaker.name.slice(0, speaker.name.lastIndexOf(" ")), speaker.name.slice(speaker.name.lastIndexOf(" ") + 1)]
        : [speaker.name];
    const nameSvg = nameLines
      .map(
        (line, i) =>
          `  <text x="56" y="${176 + i * 0}" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700" fill="${theme.name}">${escapeXml(line)}</text>`,
      )
      .join("\n");

    const backName =
      speaker.name.length > 20
        ? `  <text x="56" y="168" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700" fill="${theme.name}">${escapeXml(speaker.name)}</text>`
        : nameSvg;

    const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="900" viewBox="0 0 640 900" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="640" y2="900" gradientUnits="userSpaceOnUse">
      <stop stop-color="${theme.bgBottom}"/>
      <stop offset="1" stop-color="${theme.bgTop}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="900" rx="48" fill="url(#bg)"/>
  <rect x="56" y="72" width="528" height="5" rx="2.5" fill="${theme.accent}"/>
  <text x="56" y="124" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="4" fill="${theme.accent}">${escapeXml(speaker.badge)}</text>
${backName}
  <text x="56" y="226" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="${theme.accent}">ABOUT THE SPEAKER</text>
${bodySvg}
</svg>
`;

    fs.writeFileSync(outBack, backSvg, "utf8");
    console.log("wrote", outFront, "and", outBack);
  }
}
