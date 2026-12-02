import type { Metadata } from "next";
import "./globals.css";

// Placeholder shell. Step 10 replaces this with the [locale] layout (ru/kk) and step 13 picks a
// font that covers Cyrillic Extended (Kazakh letters: ә ғ қ ң ө ұ ү һ і). Geist is Latin-only,
// so it was removed on purpose.
export const metadata: Metadata = {
  title: "KZ Finance Hub",
  description: "A single financial profile for every personal-finance tool in Kazakhstan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
