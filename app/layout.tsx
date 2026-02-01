import type { Metadata } from "next";
import "@/app/globals.css";
import VersionFooter from "@/components/VersionFooter";

export const metadata: Metadata = {
  title: "AI Friend",
  description: "A safe, memory-aware AI companion",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface">
        {children}
        <VersionFooter />
      </body>
    </html>
  );
}
