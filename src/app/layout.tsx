import type { Metadata } from "next";
import { siteTitle, description } from "./site";
import "./globals.css";

export const metadata: Metadata = {
  title: siteTitle,
  description,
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
