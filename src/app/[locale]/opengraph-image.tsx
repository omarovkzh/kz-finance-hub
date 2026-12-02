import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";
import { routing } from "@/i18n/routing";

/**
 * The picture shown when a link is shared. Drawn at build time, one per language.
 *
 * The default font of next/og has no Cyrillic, so Onest is read from the @fontsource package
 * (a dev dependency; the files are only read during the build). Cyrillic Extended is needed for
 * the Kazakh letters, as on the site itself.
 */
export const alt = "KZ Finance Hub";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const FONT_DIR = join(process.cwd(), "node_modules/@fontsource/onest/files");
// One family name per file, listed in `fontFamily`: the renderer takes each letter from the first
// family that has it. (Files that share one name would overwrite each other.)
const FONT_FILES = [
  { name: "OnestExt", file: "onest-cyrillic-ext-700-normal.woff" },
  { name: "OnestCyr", file: "onest-cyrillic-700-normal.woff" },
  { name: "OnestLat", file: "onest-latin-700-normal.woff" },
];
const FONT_FAMILY = FONT_FILES.map(({ name }) => name).join(", ");

// The site's own colours (see --ds-* in globals.css), written out because the image renderer
// cannot read CSS variables.
const SKY = "#d9ebf5";
const PAPER = "#fffdf7";
const INK = "#0d2238";
const GOLD = "#f2b01e";

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const tMeta = await getTranslations({ locale, namespace: "Metadata" });
  const tHero = await getTranslations({ locale, namespace: "Home.hero" });

  const fonts = await Promise.all(
    FONT_FILES.map(async ({ name, file }) => ({
      name,
      data: await readFile(join(FONT_DIR, file)),
      weight: 700 as const,
      style: "normal" as const,
    })),
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: SKY,
        fontFamily: FONT_FAMILY,
        color: INK,
      }}
    >
      <div
        style={{
          width: 1040,
          height: 470,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          background: PAPER,
          borderRadius: 24,
        }}
      >
        <div style={{ display: "flex", fontSize: 36 }}>{tMeta("siteName")}</div>
        <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1 }}>{tHero("title")}</div>
        <div
          style={{ display: "flex", height: 18, width: 360, background: GOLD, borderRadius: 9 }}
        />
      </div>
    </div>,
    { ...size, fonts },
  );
}
