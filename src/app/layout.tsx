import type { Metadata, Viewport } from "next";
import { siteTitle, description } from "./site";
import "./globals.css";

export const metadata: Metadata = {
  title: siteTitle,
  description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
