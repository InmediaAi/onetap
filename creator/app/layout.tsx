import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneTap Creator Profile",
  description: "One link brands can actually book from. Paste your Instagram, TikTok, YouTube or X and publish a page with work, rates, and a brief form.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
