import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { BackgroundParticles } from "@/components/background-particles";
import { AuroraMenu } from "@/components/aurora-menu";
import { TerminalEasterEgg } from "@/components/terminal-easter-egg";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    types: { "application/rss+xml": [{ url: "/feed.xml", title: "7r00t — Security Writeups" }] },
  },
  title: {
    default: "7r00t | Cybersecurity Researcher",
    template: "%s | 7r00t",
  },
  description: SITE_DESCRIPTION,
  keywords: ["cybersecurity", "hacking", "CTF", "penetration testing", "security research", "7r00t"],
  authors: [{ name: "7r00t" }],
  creator: "7r00t",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "7r00t",
    title: "7r00t | Cybersecurity Researcher",
    description: "Cybersecurity researcher, CTF player, and penetration tester.",
  },
  twitter: {
    card: "summary_large_image",
    title: "7r00t | Cybersecurity Researcher",
    description: "Cybersecurity researcher, CTF player, and penetration tester.",
    creator: "@7r00t",
  },
  robots: {
    index: true,
    follow: true,
  },
};

import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { SpaceBackground } from "@/components/space-background";
import { SystemBoot } from "@/components/system-boot";
import { Noise } from "@/components/noise";
import { MotionPreferences } from "@/components/motion-config";
import { auth } from "@/lib/auth";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const adminSession =
    session?.user?.role === "ADMIN" ? session : null;
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(sessionStorage.getItem("booted")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("booted")}catch(e){}})();(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark"){document.documentElement.classList.remove("dark","light");document.documentElement.classList.add(t)}else if(window.matchMedia("(prefers-color-scheme: dark)").matches){document.documentElement.classList.add("dark")}else{document.documentElement.classList.remove("dark");document.documentElement.classList.add("light")}}catch(e){document.documentElement.classList.add("dark")}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="scanlines" suppressHydrationWarning>
        <a href="#main" className="skip-link">Skip to content</a>
        <SystemBoot />
        <Noise />
        <MotionPreferences>
        <AuthProvider session={adminSession}>
          <ThemeProvider>
            <div className="relative min-h-screen">
              {/* Space Theme Overlay */}
              <div className="fixed inset-0 z-0">
                <SpaceBackground />
              </div>

              {/* HUD / Particles Layer */}
              <div className="relative z-10">
                <BackgroundParticles />
                <div className="grid-bg min-h-screen">
                  <Navbar />
                  <main id="main" tabIndex={-1}>{children}</main>
                  <Footer />
                  <AuroraMenu />
                  <TerminalEasterEgg />
                </div>
              </div>
            </div>
          </ThemeProvider>
        </AuthProvider>
        </MotionPreferences>
      </body>
    </html>
  );
}


