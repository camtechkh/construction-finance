import type { Metadata, Viewport } from "next";
import "@fontsource/kantumruy-pro/400.css";
import "@fontsource/kantumruy-pro/500.css";
import "@fontsource/kantumruy-pro/600.css";
import "@fontsource/kantumruy-pro/700.css";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

export const metadata: Metadata = {
  title: { default: "ប្រព័ន្ធគ្រប់គ្រងចំណូលចំណាយគម្រោងសាងសង់", template: "%s · គម្រោងសាងសង់" },
  description: "ប្រព័ន្ធគ្រប់គ្រងចំណូល ចំណាយ ថវិកា និងរបាយការណ៍ហិរញ្ញវត្ថុ សម្រាប់គម្រោងសាងសង់",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1a3d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="km" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var f=localStorage.getItem('cf_fs');if(f>=1&&f<=4)document.documentElement.setAttribute('data-fs',f)}catch(e){}" }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
