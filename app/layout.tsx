import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Iconbox - every open-source icon, in one place",
  description:
    "A free catalog of the internet's open-source icon sets. Every icon is openly licensed, nothing paid, nothing proprietary.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Applies the saved theme before first paint (dark unless the visitor chose
// otherwise), so there is no light flash on load. Same scheme as SpotyHi.
const themeScript = `try{var t=localStorage.getItem('iconbox:theme');if(t==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';else if(t!=='light')t='dark';document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
