import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDF Insight AI - Dashboard",
  description: "Chat with your PDFs using advanced AI",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="h-full bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 font-body selection:bg-primary/30">
        {children}
      </body>
    </html>
  );
}
