import { VipPlanId } from '@/types/exam';

export const VCB_BANK_INFO = {
  bankCode: 'VCB',
  bankName: 'Vietcombank (Ngân hàng TMCP Ngoại thương Việt Nam)',
  shortBankName: 'Vietcombank (VCB)',
  accountNumber: '3356662407',
  accountName: 'TRAN VAN QUANG MINH',
};

export type GoalTrackId = 'ielts' | 'chuyen-anh' | 'hsgqg';

export interface VipPlanConfig {
  id: VipPlanId;
  name: string;
  shortLabel: string;
  priceVnd: number;
  priceDisplay: string;
  periodLabel: string;
  durationDays: number;
  badgeText?: string;
  savingsBadge?: string;
  transferCode?: 'SPRINT' | 'PRO' | 'ELITE';
  bestForGoals: GoalTrackId[];
  tagline: string;
  features: string[];
  highlight: boolean;
}

export const GOAL_TRACKS: {
  id: GoalTrackId;
  label: string;
  subtitle: string;
  recommendedPlan: Exclude<VipPlanId, 'free'>;
  reasonVi: string;
}[] = [
  {
    id: 'ielts',
    label: 'IELTS 7.5–8.5+',
    subtitle: 'Tập trung Reading C1–C2 & Writing AI không giới hạn',
    recommendedPlan: 'pro',
    reasonVi:
      'Gói VIP Pro 3 Tháng tối ưu nhất cho lộ trình nước rút IELTS 90 ngày nhờ lượt chấm AI Writing 4 tiêu chí KHÔNG GIỚI HẠN và 100% kho Từ vựng SRS C1–C2.',
  },
  {
    id: 'chuyen-anh',
    label: 'Chuyên Anh 10',
    subtitle: 'Ôn thi Sở Hà Nội (Ams/CNN), TP.HCM & các trường Chuyên tỉnh',
    recommendedPlan: 'sprint',
    reasonVi:
      'Gói VIP Sprint 30 Ngày cực kỳ linh hoạt cho giai đoạn tổng ôn 1 tháng trước kỳ thi tuyển sinh lớp 10 Chuyên Anh với trọn bộ đề Sở Hà Nội, TP.HCM & giải thích chi tiết.',
  },
  {
    id: 'hsgqg',
    label: 'Đội Tuyển HSG / HSGQG',
    subtitle: 'Luyện đề Chọn ĐTQG Vòng 1 & Vòng 2 180 phút + Olympic 30/4',
    recommendedPlan: 'elite',
    reasonVi:
      'Gói VIP Elite HSGQG 1 Năm (tiết kiệm 44%) mở trọn bộ đề Chọn ĐTQG các tỉnh Vòng 1 & Vòng 2 (như An Giang 2026–2027 105 câu + Audio + Full Script song ngữ) và AI chấm chuẩn NEC suốt 365 ngày.',
  },
];

export const VIP_PLANS: VipPlanConfig[] = [
  {
    id: 'free',
    name: 'Starter Free',
    shortLabel: 'Free',
    priceVnd: 0,
    priceDisplay: '0đ',
    periodLabel: 'Mãi mãi',
    durationDays: 0,
    bestForGoals: [],
    tagline: 'Trải nghiệm nền tảng phòng thi CBT học thuật chuẩn quốc tế.',
    highlight: false,
    features: [
      'Mở khóa toàn bộ đề thi gắn nhãn Miễn phí (4 đề nền tảng)',
      'Phòng thi CBT Màn hình kéo dãn 2 bên (Draggable Split-Screen)',
      'Chế độ Thi Thật (HH:MM:SS) & Chế độ Luyện Tập cơ bản',
      '01 lượt chấm AI Writing 4 tiêu chí / ngày',
      '12 thẻ Từ vựng học thuật C1–C2 cơ bản với phát âm UK & SM-2',
    ],
  },
  {
    id: 'sprint',
    name: 'VIP Sprint 30 Ngày',
    shortLabel: 'VIP Sprint',
    priceVnd: 59000,
    priceDisplay: '59.000đ',
    periodLabel: '1 tháng (30 ngày)',
    durationDays: 30,
    badgeText: 'TỔNG ÔN CẤP TỐC',
    transferCode: 'SPRINT',
    bestForGoals: ['chuyen-anh'],
    tagline: 'Bứt tốc 30 ngày trước kỳ thi với trọn bộ đề VIP & Script song ngữ.',
    highlight: false,
    features: [
      'Mở khóa 100% kho đề VIP (bao gồm Đề ĐTQG An Giang Vòng 2) trong 30 ngày',
      'Nghe Audio gốc + Full Script song ngữ Anh–Việt & giải thích chi tiết từng câu',
      '20 lượt chấm AI Writing chuyên sâu (Table + Essay)',
      'Lưu lịch sử làm bài & biểu đồ phân tích điểm số không giới hạn',
      'Hỗ trợ kích hoạt nhanh qua VietQR hoặc mã PIN VIP 30 ngày',
    ],
  },
  {
    id: 'pro',
    name: 'VIP Pro 3 Tháng',
    shortLabel: 'VIP Pro',
    priceVnd: 149000,
    priceDisplay: '149.000đ',
    periodLabel: '90 ngày (3 tháng)',
    durationDays: 90,
    badgeText: 'PHỔ BIẾN NHẤT',
    savingsBadge: 'Tiết kiệm 16%',
    transferCode: 'PRO',
    bestForGoals: ['ielts'],
    tagline: 'Lộ trình 90 ngày nâng tầm kỹ năng Viết & Từ vựng C1–C2 toàn diện.',
    highlight: true,
    features: [
      'Toàn bộ đặc quyền gói VIP Sprint xuyên suốt 90 ngày',
      'Chấm bài AI Writing KHÔNG GIỚI HẠN lượt (IELTS & NEC 4 tiêu chí)',
      'Mở khóa 100% kho Từ vựng học thuật SRS C1–C2 & Collocations nâng cao',
      'Cập nhật đề thi Chuyên Anh, IELTS & HSG mới hàng tuần',
      'Phân tích điểm yếu theo từng kỹ năng (Listening, Lexico, Reading, Writing)',
    ],
  },
  {
    id: 'elite',
    name: 'VIP Elite HSGQG 1 Năm',
    shortLabel: 'VIP Elite',
    priceVnd: 399000,
    priceDisplay: '399.000đ',
    periodLabel: '365 ngày (12 tháng)',
    durationDays: 365,
    badgeText: 'ĐỘI TUYỂN QUỐC GIA',
    savingsBadge: 'TIẾT KIỆM 44%',
    transferCode: 'ELITE',
    bestForGoals: ['hsgqg'],
    tagline: 'Đặc quyền trọn năm dành riêng cho chiến binh Đội tuyển HSG Tỉnh & HSGQG.',
    highlight: false,
    features: [
      'Toàn bộ đặc quyền VIP Pro xuyên suốt 365 ngày (chỉ ~1.090đ/ngày)',
      'Trọn bộ đề Chọn ĐTQG các tỉnh Vòng 1 & Vòng 2 180 phút có Audio & Full Script',
      'AI Examiner chấm chuyên biệt theo barem Hướng dẫn chấm NEC (Table 2.0đ + Essay 3.0đ)',
      'Ưu tiên yêu cầu số hóa & giải chi tiết đề thi tỉnh của bạn trong 48h',
      'Huy hiệu VIP Elite Vàng trên hồ sơ học viên',
    ],
  },
];

export interface ComparisonRow {
  feature: string;
  free: string;
  sprint: string;
  pro: string;
  elite: string;
}

export const PLAN_COMPARISON_MATRIX: ComparisonRow[] = [
  {
    feature: 'Đề thi Miễn phí & Phòng thi CBT kéo dãn 2 bên',
    free: 'Đầy đủ (4 đề)',
    sprint: 'Đầy đủ',
    pro: 'Đầy đủ',
    elite: 'Đầy đủ',
  },
  {
    feature: 'Kho đề VIP & Đề Chọn ĐTQG 180 phút (105 câu)',
    free: 'Khóa',
    sprint: 'Mở 100% (30 ngày)',
    pro: 'Mở 100% (90 ngày)',
    elite: 'Mở 100% (365 ngày)',
  },
  {
    feature: 'Audio gốc + Full Script song ngữ Anh–Việt & Giải chi tiết',
    free: 'Chỉ đề Free',
    sprint: 'Toàn bộ đề VIP',
    pro: 'Toàn bộ đề VIP',
    elite: 'Toàn bộ + Đề ĐTQG V1 & V2',
  },
  {
    feature: 'Lượt chấm AI Writing Examiner (Table + Essay)',
    free: '1 lượt / ngày',
    sprint: '20 lượt / tháng',
    pro: 'Không giới hạn',
    elite: 'Không giới hạn (chuẩn NEC)',
  },
  {
    feature: 'Kho Từ vựng SRS C1–C2 (SM-2 + UK Audio)',
    free: '12 thẻ cơ bản',
    sprint: 'Bộ cốt lõi',
    pro: '100% kho C1–C2',
    elite: '100% kho C1–C2 + Idioms NEC',
  },
  {
    feature: 'Lưu lịch sử làm bài & Biểu đồ tiến độ Recharts',
    free: 'Cơ bản',
    sprint: 'Không giới hạn',
    pro: 'Không giới hạn',
    elite: 'Không giới hạn',
  },
  {
    feature: 'Ưu tiên yêu cầu thêm đề Chọn ĐTQG tỉnh mới',
    free: '—',
    sprint: '—',
    pro: 'Cập nhật hàng tuần',
    elite: 'Ưu tiên số 1 (48h)',
  },
];

export function buildVietQrTransferNote(
  planId: Exclude<VipPlanId, 'free'>,
  userEmail?: string | null
): string {
  const plan = VIP_PLANS.find((p) => p.id === planId);
  const code = plan?.transferCode || planId.toUpperCase();
  const cleanEmail = (userEmail || 'hocvien@email.com').trim().toLowerCase();
  return `LEXIPEAK ${code} ${cleanEmail}`;
}

export function buildVietcombankQrUrl(
  planId: Exclude<VipPlanId, 'free'>,
  userEmail?: string | null
): { qrUrl: string; amount: number; transferNote: string; plan: VipPlanConfig } {
  const plan = VIP_PLANS.find((p) => p.id === planId) || VIP_PLANS[2];
  const amount = plan.priceVnd;
  const transferNote = buildVietQrTransferNote(planId, userEmail);
  const qrUrl = `https://img.vietqr.io/image/VCB-3356662407-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
    transferNote
  )}&accountName=TRAN%20VAN%20QUANG%20MINH`;
  return { qrUrl, amount, transferNote, plan };
}
