import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneTap Creator Profile",
  description: "Your Instagram shows your world. OneTap shows brands how to work with you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
