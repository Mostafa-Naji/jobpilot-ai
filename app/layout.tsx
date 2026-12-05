import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: "JobPilot AI",
  description:
    "An Arabic workspace for CV matching, application reviews and interview practice.",
  openGraph: {
    title: "JobPilot AI",
    description:
      "Find better-fit roles, review every application, and prepare for interviews with guided practice.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "JobPilot AI",
    description:
      "Better-fit applications. Explicit approval. Stronger interview preparation.",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
