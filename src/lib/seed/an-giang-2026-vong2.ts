import { ExamContent } from '@/types/exam';
import { AN_GIANG_LISTENING_SECTION } from './an-giang-listening';
import { AN_GIANG_LANGUAGE_SECTION, AN_GIANG_WRITING_SECTION } from './an-giang-language-writing';
import { AN_GIANG_READING_SECTION } from './an-giang-reading';

export const AN_GIANG_2026_VONG2_EXAM: ExamContent = {
  slug: 'de-chon-dtqg-an-giang-2026-2027-vong-2',
  summary: {
    slug: 'de-chon-dtqg-an-giang-2026-2027-vong-2',
    title: 'Đề Chọn ĐTQG An Giang 2026–2027 – Vòng 2 (Full 180 Phút)',
    subtitle:
      'Đề thi chính thức Ngày 1 (13/8/2026): Trọn bộ 105 câu Nghe – Ngữ pháp – Đọc hiểu + 2 bài Viết học thuật, kèm Audio gốc 29:33, Full Script song ngữ & giải thích chi tiết.',
    category: 'HSGQG (NEC)',
    level: 'C2 / NEC Round 2',
    access: 'vip',
    mode: 'full-exam',
    featured: true,
    isPublic: true,
    durationMin: 180,
    questionCount: 105,
    totalPoints: 18.0,
    tags: ['Full Exam 180p', 'Audio + Song ngữ', '105 Câu + 2 Writing', 'An Giang 2026–2027'],
    coverTheme: 'amber',
    hasAudio: true,
    provinceOrSource: 'Sở GD&ĐT An Giang',
    updatedAt: '2026-12-21T00:00:00.000Z',
  },
  examHeader: {
    authority: 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG',
    examName: 'KỲ THI CHỌN ĐỘI TUYỂN DỰ THI HSG QUỐC GIA THPT – VÒNG 2',
    schoolYear: 'NĂM HỌC 2026 – 2027',
    subject: 'Môn thi: TIẾNG ANH (Đề thi chính thức gồm 09 trang)',
    examDate: 'Ngày thi thứ nhất: 13/8/2026 · Thời gian: 180 phút',
    notes: [
      'Phần Nghe (5.0 điểm): Part 1–2 nghe 1 lần; Part 3–4 nghe 2 lần.',
      'Phần Đọc & Ngôn ngữ (8.0 điểm): II.1 Language in Use (3.0 điểm) + II.2 Reading Comprehension (5.0 điểm).',
      'Phần Viết (5.0 điểm): Part 1 Mô tả bảng số liệu UN 2019–2100 (2.0 điểm) + Part 2 Nghị luận học thuật 300+ từ (3.0 điểm).',
    ],
  },
  sections: [
    AN_GIANG_LISTENING_SECTION,
    AN_GIANG_LANGUAGE_SECTION,
    AN_GIANG_READING_SECTION,
    AN_GIANG_WRITING_SECTION,
  ],
};
