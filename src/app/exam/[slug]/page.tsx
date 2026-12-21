import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { ExamWorkspaceClient } from '@/components/ExamWorkspaceClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const found = ALL_SEED_SUMMARIES.find((e) => e.slug === slug);
  return {
    title: found ? found.title : 'Phòng Thi CBT Học Thuật',
    description: found
      ? found.subtitle
      : 'Phòng thi CBT màn hình kéo dãn 2 bên với Chế độ Thi Thật và AI Examiner.',
  };
}

export default async function ExamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-full items-center justify-center bg-white text-sm font-semibold text-slate-600">
          Đang khởi tạo phòng thi CD-IELTS...
        </div>
      }
    >
      <ExamWorkspaceClient slug={slug} />
    </Suspense>
  );
}
