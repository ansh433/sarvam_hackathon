import "@fontsource/baloo-2/500.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/khand/700.css";
import "@fontsource/modak/400.css";
import "../design/styles/tokens.css";
import "../design/styles/base.css";
import "../design/styles/screens.css";
import "../design/styles/boards.css";
import "../design/styles/design-page.css";
import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { BRAND_LINE, BRAND_NAME } from "../brand.ts";
import { ORNAMENT_CSS_VARIABLES, PAINT } from "../design/art/ornament.ts";
import { publicUrl } from "../shared/env.ts";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: BRAND_NAME,
  description: BRAND_LINE,
  openGraph: { siteName: BRAND_NAME, type: "website", title: BRAND_NAME, description: BRAND_LINE },
};

export const viewport: Viewport = {
  themeColor: PAINT.yellow,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={ORNAMENT_CSS_VARIABLES as CSSProperties}>
      <body>
        <div id="app">{children}</div>
      </body>
    </html>
  );
}
