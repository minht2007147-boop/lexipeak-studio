import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';
import { AuthModal } from '@/components/AuthModal';
import { VipCheckoutModal } from '@/components/VipCheckoutModal';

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
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-[#F5F7FB] text-slate-900">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white py-6">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
              <p className="font-medium text-slate-600">
                © {new Date().getFullYear()} LexiPeak Practice Studio · Không gian luyện đề học thuật chuyên sâu.
              </p>
              <div className="flex items-center gap-4">
                <span>HSGQG (NEC)</span>
                <span>·</span>
                <span>Chuyên Anh 10</span>
                <span>·</span>
                <span>Olympic 30/4</span>
                <span>·</span>
                <span>IELTS Academic</span>
              </div>
            </div>
          </footer>
          <AuthModal />
          <VipCheckoutModal />
        </AuthProvider>
      </body>
    </html>
  );
}
