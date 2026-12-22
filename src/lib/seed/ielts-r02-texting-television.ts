import { ExamContent } from '@/types/exam';

const HEADING_OPTIONS = [
  { label: 'i', text: 'i' },
  { label: 'iii', text: 'iii' },
  { label: 'iv', text: 'iv' },
  { label: 'v', text: 'v' },
  { label: 'vi', text: 'vi' },
  { label: 'vii', text: 'vii' },
  { label: 'viii', text: 'viii' },
];

const COMPANY_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F'].map((label) => ({
  label,
  text: label,
}));

export const IELTS_R02_TEXTING_TV_EXAM: ExamContent = {
  slug: 'ielts-reading-texting-the-television',
  summary: {
    slug: 'ielts-reading-texting-the-television',
    title: 'IELTS-R02: Texting the Television (Passage 3 · Q28–40)',
    subtitle:
      'Bài đọc IELTS Academic chuẩn CBT gồm 7 đoạn A–G với 3 dạng câu hỏi trọng tâm: Matching Headings (i–ix), Multiple Choice và Matching Companies (A–F).',
    category: 'IELTS Academic',
    level: 'Band 7.5–8.5',
    access: 'free',
    mode: 'standard',
    featured: false,
    displayPriority: 2,
    isPublic: true,
    durationMin: 20,
    questionCount: 13,
    totalPoints: 13,
    tags: ['IELTS-R02', 'Matching Headings', 'Radio Matrix A–F', 'Passage 3'],
    coverTheme: 'cyan',
    hasAudio: false,
    provinceOrSource: 'LexiPeak IELTS Academic Series',
    updatedAt: '2026-12-22T00:00:00.000Z',
  },
  sections: [
    {
      id: 'ielts-r02-sec-1',
      code: 'P3',
      title: 'Reading Passage 3 — Texting the Television',
      pointsLabel: '13 points · Questions 28–40',
      parts: [
        {
          id: 'ielts-r02-part-1',
          title: 'Texting the Television (Sections A–G)',
          subtitle: 'Questions 28–40 (1.0 pt/question · Recommended time: 20 minutes)',
          instructions:
            'Read Sections A–G carefully. Answer Questions 28–32 (Matching Headings), Questions 33–35 (Multiple Choice), and Questions 36–40 (Matching Companies A–F).',
          pointsLabel: '13.0 pts',
          passageTitle: 'TEXTING THE TELEVISION',
          passageSource: 'Adapted Academic Reading Practice — Interactive Media Studies',
          passage: [
            {
              label: 'A',
              text: 'For decades, television operated as a strictly one-way broadcast medium: networks transmitted curated schedules into living rooms while audiences remained silent recipients. Yet the rapid ubiquity of mobile handsets quietly dissolved that barrier. By inviting viewers to send short SMS messages that appeared live on screen or influenced plot votes, broadcasters discovered a low-cost bridge between passive watching and active participation.',
            },
            {
              label: 'B',
              text: 'Early experiments with interactive television in the late 1990s had relied heavily on expensive set-top boxes and dedicated return cables, leaving most households unable or unwilling to upgrade. By contrast, text messaging leveraged hardware that millions of viewers already carried in their pockets. Producers at Nordic Vision realized they could launch real-time polls within days rather than years, bypassing the sluggish rollout of proprietary digital decoders.',
            },
            {
              label: 'C',
              text: 'The commercial arithmetic proved equally compelling. Traditional advertising revenues were fragmenting across dozens of niche satellite channels, forcing networks to seek direct-to-viewer income streams. Premium-rate text votes, priced at a fraction of a pound per message, generated substantial revenue during peak entertainment finales. Media analysts at ClearWave Consulting noted that a single televised talent contest could attract over four million paid messages in ninety minutes.',
            },
            {
              label: 'D',
              text: 'However, opening a live broadcast to unedited public commentary introduced acute editorial and regulatory hazards. Broadcasters quickly encountered spam floods, coded profanity, and coordinated voting campaigns orchestrated by automated scripts. In response, companies such as ShieldText built hybrid moderation pipelines combining keyword filters with human editors who vetted every incoming line within seconds before it scrolled across the screen.',
            },
            {
              label: 'E',
              text: 'Audience researchers soon observed that text-driven interaction altered the social ritual of watching television itself. Rather than isolating viewers behind individual screens, on-screen message tickers fostered a shared sense of immediacy—especially among younger demographics watching live sports or late-night music countdowns. Focus groups run by MetroPulse Media revealed that participants stayed tuned nearly forty percent longer when their peers’ remarks appeared alongside the programme.',
            },
            {
              label: 'F',
              text: 'Not every genre benefited equally from this convergence. While reality contests, quiz shows, and regional news bulletins thrived on instant viewer feedback, prestige drama producers resisted on-screen distractions that fractured narrative immersion. Even when networks tried restricting SMS prompts to commercial breaks, drama viewers showed minimal appetite for interrupting emotionally absorbing storylines to tap out replies.',
            },
            {
              label: 'G',
              text: 'Although smartphone apps and social-media hashtags eventually superseded basic SMS tickers, the structural legacy of texting the television endures. Modern second-screen platforms—pioneered by firms like SyncCast Labs and OrbitScreen—still rely on the same core psychology first proven by text-to-TV: audiences value immediacy, visible recognition, and the feeling that their collective voice can steer what unfolds on air.',
            },
          ],
          listOfHeadings: [
            { label: 'i', text: 'Safeguarding live broadcasts from disruptive viewer input' },
            { label: 'ii', text: 'How mobile phones broke television’s one-way broadcast tradition' },
            { label: 'iii', text: 'Why existing handsets outperformed costly interactive hardware' },
            { label: 'iv', text: 'Generating direct income as conventional ad revenue fragmented' },
            { label: 'v', text: 'Deepening viewer engagement through shared real-time community' },
            { label: 'vi', text: 'The lasting influence of SMS interactivity on modern second-screen apps' },
            { label: 'vii', text: 'Government bans on premium-rate telephone competitions' },
            { label: 'viii', text: 'Why broadcasters abandoned live sports coverage entirely' },
            { label: 'ix', text: 'Programme formats where text participation failed to take hold' },
          ],
          headingExamples: [
            { sectionLabel: 'Section A', headingLabel: 'ii' },
            { sectionLabel: 'Section F', headingLabel: 'ix' },
          ],
          companyLegend: [
            { label: 'A', name: 'Nordic Vision' },
            { label: 'B', name: 'ClearWave Consulting' },
            { label: 'C', name: 'ShieldText' },
            { label: 'D', name: 'MetroPulse Media' },
            { label: 'E', name: 'SyncCast Labs' },
            { label: 'F', name: 'OrbitScreen' },
          ],
          questions: [
            // Q28-32: Matching Headings
            {
              id: 'r02-q28',
              number: 28,
              type: 'mcq',
              prompt: 'Section B',
              points: 1,
              options: HEADING_OPTIONS,
              correctAnswer: 'iii',
              acceptedAnswers: ['iii'],
              hintVi: 'Đoạn B so sánh set-top box đắt đỏ với điện thoại có sẵn trong túi khán giả.',
              explanationVi:
                'Đoạn B giải thích lý do SMS vượt trội hơn phần cứng tương tác đắt tiền nhờ tận dụng điện thoại sẵn có → iii.',
            },
            {
              id: 'r02-q29',
              number: 29,
              type: 'mcq',
              prompt: 'Section C',
              points: 1,
              options: HEADING_OPTIONS,
              correctAnswer: 'iv',
              acceptedAnswers: ['iv'],
              hintVi: 'Chú ý cụm "commercial arithmetic", "advertising revenues were fragmenting" và "direct-to-viewer income".',
              explanationVi:
                'Đoạn C phân tích cách tin nhắn bình chọn tạo nguồn thu trực tiếp khi doanh thu quảng cáo truyền thống phân mảnh → iv.',
            },
            {
              id: 'r02-q30',
              number: 30,
              type: 'mcq',
              prompt: 'Section D',
              points: 1,
              options: HEADING_OPTIONS,
              correctAnswer: 'i',
              acceptedAnswers: ['i'],
              hintVi: 'Đoạn D nói về spam, ngôn từ xấu và quy trình kiểm duyệt trước khi lên sóng.',
              explanationVi:
                'Đoạn D tập trung vào rủi ro biên tập và giải pháp lọc/kiểm duyệt nội dung bảo vệ chương trình trực tiếp → i.',
            },
            {
              id: 'r02-q31',
              number: 31,
              type: 'mcq',
              prompt: 'Section E',
              points: 1,
              options: HEADING_OPTIONS,
              correctAnswer: 'v',
              acceptedAnswers: ['v'],
              hintVi: 'Xem kết quả khảo sát về "shared sense of immediacy" và thời lượng xem tăng gần 40%.',
              explanationVi:
                'Đoạn E chỉ ra tương tác SMS tạo cảm giác cộng đồng tức thời và giữ chân khán giả lâu hơn → v.',
            },
            {
              id: 'r02-q32',
              number: 32,
              type: 'mcq',
              prompt: 'Section G',
              points: 1,
              options: HEADING_OPTIONS,
              correctAnswer: 'vi',
              acceptedAnswers: ['vi'],
              hintVi: 'Đoạn G nói về di sản cấu trúc ("structural legacy") của SMS đối với các ứng dụng second-screen ngày nay.',
              explanationVi:
                'Đoạn G khẳng định các ứng dụng smartphone ngày nay vẫn kế thừa nguyên lý tâm lý của text-to-TV → vi.',
            },

            // Q33-35: Multiple Choice (compact 2-column options)
            {
              id: 'r02-q33',
              number: 33,
              type: 'mcq',
              prompt: 'Why did late-1990s interactive TV trials fail to gain mass adoption?',
              points: 1,
              options: [
                { label: 'A', text: 'They required costly set-top hardware and cables.' },
                { label: 'B', text: 'Mobile carriers blocked television polls.' },
                { label: 'C', text: 'Viewers preferred printed postal ballots.' },
                { label: 'D', text: 'Satellite channels refused to air live shows.' },
              ],
              correctAnswer: 'A',
              acceptedAnswers: ['A'],
              hintVi: 'Xem câu đầu đoạn B.',
              explanationVi:
                'Đoạn B nêu rõ các thử nghiệm cuối thập niên 1990 phụ thuộc vào hộp giải mã (set-top boxes) đắt tiền và dây cáp riêng → A.',
            },
            {
              id: 'r02-q34',
              number: 34,
              type: 'mcq',
              prompt: 'How did broadcasters prevent offensive messages from appearing on air?',
              points: 1,
              options: [
                { label: 'A', text: 'By delaying broadcasts by twenty-four hours.' },
                { label: 'B', text: 'By pairing automated filters with human editors.' },
                { label: 'C', text: 'By banning viewers under eighteen from texting.' },
                { label: 'D', text: 'By charging prohibitive fees per message.' },
              ],
              correctAnswer: 'B',
              acceptedAnswers: ['B'],
              hintVi: 'Xem câu cuối đoạn D về "hybrid moderation pipelines".',
              explanationVi:
                'Đoạn D mô tả quy trình kiểm duyệt kết hợp bộ lọc từ khóa tự động và biên tập viên con người → B.',
            },
            {
              id: 'r02-q35',
              number: 35,
              type: 'mcq',
              prompt: 'Why did prestige drama producers reject on-screen SMS tickers?',
              points: 1,
              options: [
                { label: 'A', text: 'Drama episodes were too short for polls.' },
                { label: 'B', text: 'Advertisers opposed mid-episode texts.' },
                { label: 'C', text: 'On-screen prompts disrupted narrative immersion.' },
                { label: 'D', text: 'Actors negotiated clauses against live tickers.' },
              ],
              correctAnswer: 'C',
              acceptedAnswers: ['C'],
              hintVi: 'Kiểm tra đoạn F về "prestige drama producers".',
              explanationVi:
                'Đoạn F nêu nhà sản xuất phim chính kịch phản đối các dòng chữ trên màn hình vì làm gián đoạn sự đắm chìm vào mạch truyện → C.',
            },

            // Q36-40: Matching Companies A-F (Sticky Blue-Header Radio Matrix)
            {
              id: 'r02-q36',
              number: 36,
              type: 'mcq',
              prompt: 'Demonstrated that viewer polls could launch rapidly without custom decoders.',
              points: 1,
              options: COMPANY_OPTIONS,
              correctAnswer: 'A',
              acceptedAnswers: ['A'],
              hintVi: 'Tìm tên công ty được nhắc trong đoạn B.',
              explanationVi:
                'Đoạn B: "Producers at Nordic Vision realized they could launch real-time polls within days..." → A (Nordic Vision).',
            },
            {
              id: 'r02-q37',
              number: 37,
              type: 'mcq',
              prompt: 'Estimated that a single televised finale could attract over four million paid texts.',
              points: 1,
              options: COMPANY_OPTIONS,
              correctAnswer: 'B',
              acceptedAnswers: ['B'],
              hintVi: 'Tìm đơn vị phân tích truyền thông trong đoạn C.',
              explanationVi:
                'Đoạn C: "Media analysts at ClearWave Consulting noted that a single televised talent contest could attract over four million paid messages..." → B (ClearWave Consulting).',
            },
            {
              id: 'r02-q38',
              number: 38,
              type: 'mcq',
              prompt: 'Developed a combined software-and-human screening system for incoming texts.',
              points: 1,
              options: COMPANY_OPTIONS,
              correctAnswer: 'C',
              acceptedAnswers: ['C'],
              hintVi: 'Xem công ty xây dựng hệ thống kiểm duyệt ở đoạn D.',
              explanationVi:
                'Đoạn D: "companies such as ShieldText built hybrid moderation pipelines..." → C (ShieldText).',
            },
            {
              id: 'r02-q39',
              number: 39,
              type: 'mcq',
              prompt: 'Found that peer commentary kept audiences watching nearly forty percent longer.',
              points: 1,
              options: COMPANY_OPTIONS,
              correctAnswer: 'D',
              acceptedAnswers: ['D'],
              hintVi: 'Tìm đơn vị thực hiện focus groups ở đoạn E.',
              explanationVi:
                'Đoạn E: "Focus groups run by MetroPulse Media revealed that participants stayed tuned nearly forty percent longer..." → D (MetroPulse Media).',
            },
            {
              id: 'r02-q40',
              number: 40,
              type: 'mcq',
              prompt: 'Pioneered modern second-screen platforms rooted in text-to-TV psychology.',
              points: 1,
              options: COMPANY_OPTIONS,
              correctAnswer: 'E / F',
              acceptedAnswers: ['E', 'F'],
              hintVi: 'Xem hai công ty tiên phong được nêu ở đoạn G.',
              explanationVi:
                'Đoạn G nêu cả SyncCast Labs (E) và OrbitScreen (F) đều tiên phong phát triển nền tảng second-screen hiện đại → E hoặc F.',
            },
          ],
        },
      ],
    },
  ],
};
