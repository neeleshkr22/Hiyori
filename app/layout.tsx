import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/lora";
import "@fontsource-variable/lora/wght-italic.css";
import "./styles.css";
import "./landing.css";
import "./motion.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};
export const metadata: Metadata = {
  title: "Hiyori · Your daily journal",
  icons: { icon: "/sun.svg", apple: "/icon-192.png" },
  description:
    "Reflect on your days, build habits, and watch the patterns of your year unfold.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
