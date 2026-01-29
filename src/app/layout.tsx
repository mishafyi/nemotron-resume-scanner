import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Nemotron Resume Scanner — AI Resume Analysis for Space Jobs",
  description:
    "Upload your resume and get an ATS compatibility score, missing keyword analysis, and an AI-rewritten PDF. Powered by NVIDIA Nemotron vision model via OpenRouter.",
  openGraph: {
    title: "Nemotron Resume Scanner",
    description: "AI-powered resume analysis for the space industry. Built with NVIDIA Nemotron.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased bg-app text-white min-h-svh`}
      >
        {/* Simple header */}
        <header className="border-b border-white/10 bg-white/[.02]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-white">
                Nemotron <span className="brand-gradient">Resume Scanner</span>
              </span>
            </div>
            <a
              href="https://zerogtalent.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-white/50 hover:text-white/80 transition-colors"
            >
              zerogtalent.com
            </a>
          </div>
        </header>

        <main>{children}</main>

        {/* Simple footer */}
        <footer className="border-t border-white/10 bg-white/[.02] mt-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
            <p>
              Built with{" "}
              <a href="https://build.nvidia.com/nvidia/nemotron-nano-12b-v2-vl" target="_blank" rel="noopener noreferrer" className="text-[#76b900] hover:underline">
                NVIDIA Nemotron
              </a>
              {" "}via{" "}
              <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
                OpenRouter
              </a>
            </p>
            <a
              href="https://github.com/misha-obrezanu/nemotron-resume-scanner"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 hover:text-white/80 transition-colors"
            >
              GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
