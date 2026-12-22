import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppShellChrome } from '@/components/AppShellChrome';
import { AuthModal } from '@/components/AuthModal';
import { VipCheckoutModal } from '@/components/VipCheckoutModal';
import { SecurityShieldGate } from '@/components/SecurityShieldGate';

export const metadata: Metadata = {
  title: {
    default: 'LexiPeak Practice Studio — Luyện Đề HSGQG, Chuyên Anh & IELTS Học Thuật',
    template: '%s | LexiPeak Practice Studio',
  },
  description:
    'Phòng luyện thi học thuật trực tuyến chuẩn CBT màn hình kéo dãn 2 bên dành cho Đội tuyển HSG Quốc gia (NEC), Chuyên Anh 10, Olympic 30/4 và IELTS Academic 7.5–8.5+.',
  keywords: [
    'HSGQG Tiếng Anh',
    'Đề chọn ĐTQG Tiếng Anh',
    'An Giang 2026-2027 Vòng 2',
    'Chuyên Anh 10',
    'IELTS Academic CBT',
    'Từ vựng C1 C2 SRS',
  ],
  openGraph: {
    title: 'LexiPeak Practice Studio — Phòng Thi Học Thuật HSGQG & IELTS',
    description:
      'Trải nghiệm Chế độ Thi Thật 180 phút, màn hình kéo dãn 2 bên, Audio kèm Full Script song ngữ và chấm bài AI Writing 4 tiêu chí.',
    locale: 'vi_VN',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-site-theme="obsidian">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,500;0,8..60,600;0,8..60,700;1,8..60,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-[#060913] text-slate-900">
        <ThemeProvider>
          <AuthProvider>
            <SecurityShieldGate />
            <AppShellChrome>{children}</AppShellChrome>
            <AuthModal />
            <VipCheckoutModal />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
