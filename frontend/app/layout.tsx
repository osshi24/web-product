import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/ui/NavBar";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { Suspense } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Đánh giá Mỹ phẩm",
  description: "Phân tích và đánh giá mỹ phẩm từ dữ liệu thực tế",
};

// Inline script runs synchronously before hydration to prevent theme flash.
// Reads localStorage first, falls back to prefers-color-scheme.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(t===null&&d)){document.documentElement.classList.add('dark')}}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-canvas text-ink font-sans antialiased min-h-screen">
        <ThemeProvider>
          <Suspense>
            <NavBar />
          </Suspense>
          <main className="max-w-[1440px] mx-auto px-lg py-xl">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
