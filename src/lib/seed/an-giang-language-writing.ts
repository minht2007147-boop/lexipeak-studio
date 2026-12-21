import { ExamSection } from '@/types/exam';

export const AN_GIANG_LANGUAGE_SECTION: ExamSection = {
  id: 'sec-language-in-use',
  code: 'II.1',
  title: 'II.1. LANGUAGE IN USE',
  pointsLabel: '3.0 points · Questions 36–55',
  description:
    'Lexico-grammar, structural collocations, contextual word formation, and academic text error correction.',
  parts: [
    {
      id: 'lang-part-1',
      title: 'Part 1 — Cultural Symbolism of the Egg (Guided Cloze)',
      subtitle: 'Questions 36–40 (0.5 point · 0.1 pt/correct answer)',
      instructions:
        'For questions 36–40, read the passage below and decide which answer (A, B, C, or D) best fits each space.',
      pointsLabel: '0.5 pt',
      passageTitle: 'The Symbolism & Artistry of the Egg',
      passageSource: 'Adapted from Thomson Practice Tests',
      passageParagraphs: [
        'In ancient times, the egg was a symbol of life, birth and fertility, and it (36) ______________, representing the very beginnings of time and the birth of the universe. It was also believed that the egg had magical powers: it could ward off storms, illnesses and the evil eye. In many societies, (37) ______________ that coincided with the spring – a time of new life and growth after the long hard winter.',
        'Today, eggs (38) ______________ in many cultural and religious events – such as Easter – and shell decoration is (39) ______________. The symmetrical form of the egg – often (40) ______________ – lends itself to a great variety of decorative techniques: it can be dyed, painted and embellished with leaves and flowers, and even gold, silver and precious jewels.',
      ],
      questions: [
        {
          id: 'ag-q36',
          number: 36,
          type: 'mcq',
          prompt: 'Select the best phrase for space (36):',
          points: 0.1,
          options: [
            { label: 'A', text: 'created prominent features in several myths' },
            { label: 'B', text: 'severed features in prominently mythical creations' },
            { label: 'C', text: 'featured prominently in several creation myths' },
            { label: 'D', text: 'created several mythical features in prominence' },
          ],
          correctAnswer: 'C',
          acceptedAnswers: ['C'],
          hintVi: 'Collocation chuẩn C2: "feature prominently in..." (xuất hiện nổi bật trong...) + "creation myths" (thần thoại sáng thế).',
          explanationVi:
            'Cấu trúc chuẩn xác về ngữ nghĩa và collocation: "featured prominently in several creation myths" (xuất hiện nổi bật trong nhiều thần thoại sáng thế — khớp vế sau "the birth of the universe") → C.',
        },
        {
          id: 'ag-q37',
          number: 37,
          type: 'mcq',
          prompt: 'Select the best clause for space (37):',
          points: 0.1,
          options: [
            { label: 'A', text: 'eggs decorated at rituals and ceremonies were at the centre' },
            { label: 'B', text: 'decorated eggs were at the centre of rituals and ceremonies' },
            { label: 'C', text: 'ritual and ceremonies decorated with eggs were central' },
            { label: 'D', text: 'rituals and ceremonies centred on decorating eggs' },
          ],
          correctAnswer: 'B',
          acceptedAnswers: ['B'],
          hintVi: 'Mệnh đề quan hệ phía sau "that coincided with the spring" bổ nghĩa cho danh từ đứng ngay trước "that".',
          explanationVi:
            'Phía sau chỗ trống là "that coincided with the spring", nên danh từ cuối chỗ trống phải là "rituals and ceremonies" (các nghi lễ trùng với mùa xuân). "decorated eggs were at the centre of rituals and ceremonies [that coincided with the spring]" vừa mạch lạc vừa chuẩn ngữ pháp → B.',
        },
        {
          id: 'ag-q38',
          number: 38,
          type: 'mcq',
          prompt: 'Select the best phrase for space (38):',
          points: 0.1,
          options: [
            { label: 'A', text: 'continue their importance' },
            { label: 'B', text: 'have an important continuation' },
            { label: 'C', text: 'continue to be important' },
            { label: 'D', text: 'themselves continue importantly' },
          ],
          correctAnswer: 'C',
          acceptedAnswers: ['C'],
          hintVi: 'Cấu trúc tự nhiên với động từ "continue": continue + to-infinitive + adjective.',
          explanationVi:
            '"continue to be important in many cultural and religious events" là diễn đạt tự nhiên và chuẩn xác nhất trong văn phong học thuật → C.',
        },
        {
          id: 'ag-q39',
          number: 39,
          type: 'mcq',
          prompt: 'Select the best phrase for space (39):',
          points: 0.1,
          options: [
            { label: 'A', text: 'an effective vehicle for demonstrating artistic skills' },
            { label: 'B', text: 'a skillful means of effective artistic demonstration' },
            { label: 'C', text: 'an artistic way to effectively demonstrate skills' },
            { label: 'D', text: 'a demonstrative instrument of artistic skills' },
          ],
          correctAnswer: 'A',
          acceptedAnswers: ['A'],
          hintVi: 'Nghĩa ẩn dụ C1/C2 của "vehicle": a vehicle for doing something (phương tiện truyền tải/thể hiện điều gì).',
          explanationVi:
            'Collocation C2 chuẩn: "an effective vehicle for demonstrating artistic skills" (một phương tiện hiệu quả để thể hiện kỹ năng nghệ thuật) → A.',
        },
        {
          id: 'ag-q40',
          number: 40,
          type: 'mcq',
          prompt: 'Select the best participial phrase for space (40):',
          points: 0.1,
          options: [
            { label: 'A', text: 'considers one of the most aesthetically pleasing natural shapes' },
            { label: 'B', text: "considered one of nature's most aesthetically pleasing by shape" },
            { label: 'C', text: 'considered by nature one of the most aesthetically pleasing shapes' },
            { label: 'D', text: 'considered one of the most aesthetically pleasing shapes in nature' },
          ],
          correctAnswer: 'D',
          acceptedAnswers: ['D'],
          hintVi: 'Rút gọn mệnh đề quan hệ bị động bổ nghĩa cho "The symmetrical form of the egg".',
          explanationVi:
            'Rút gọn bị động "often considered one of the most aesthetically pleasing shapes in nature" (thường được xem là một trong những hình khối đẹp mắt nhất trong tự nhiên). A sai chủ động; B sai "by shape"; C sai "considered by nature" → D.',
        },
      ],
    },
    {
      id: 'lang-part-2',
      title: 'Part 2 — Literary & Idiomatic Precision (Guided Cloze)',
      subtitle: 'Questions 41–45 (0.5 point · 0.1 pt/correct answer)',
      instructions:
        'For questions 41–45, read the passage below and decide which answer (A, B, C, or D) best fits each space.',
      pointsLabel: '0.5 pt',
      passageTitle: 'Against Injustice & Class Priggishness',
      passageSource: 'Adapted from Tower Bridge',
      passageParagraphs: [
        "He was infuriated with injustice; even its veneer overwhelmed him! He was once convinced he was the kind of person seeking difficulty in life. He (41) ______________ to battle against the vicissitudes of life, where the truth resided. But in vain. The grandeur of his soul, though, heartlessness, and (42) ______________, some people's class mentality and priggishness – they weren't more than twenty or thirty people – wearied him so much and made him buckle.",
        "Besides, he wasn't the only one to buckle... Jenny's red letter was proof enough. He was wan, colourless, but there was not a (43) ______________ of spite on his face against those twenty people who had hurt him. It was the mentality they represented that he was faced with, not themselves. He had learnt to be magnanimous, and (44) ______________ his beliefs, at a level of arguments, not personal altercations. He was ‘large’ when it came to behaviour, despite his humble beginnings... There was something important he had been trying to share with those ‘select few’, but they wouldn't listen. Obviously, they thought they were (45) ______________ compared to him!",
      ],
      questions: [
        {
          id: 'ag-q41',
          number: 41,
          type: 'mcq',
          prompt: 'Select the best verb for space (41):',
          points: 0.1,
          options: [
            { label: 'A', text: 'prolonged' },
            { label: 'B', text: 'elongated' },
            { label: 'C', text: 'longed' },
            { label: 'D', text: 'lengthened' },
          ],
          correctAnswer: 'C',
          acceptedAnswers: ['C'],
          hintVi: 'Động từ đi với to-infinitive mang nghĩa "khao khát mãnh liệt": ___ to do sth.',
          explanationVi:
            '"long to do something" = khao khát làm gì ("He longed to battle against the vicissitudes of life"). Ba phương án còn lại mang nghĩa kéo dài thời gian/chiều dài → C.',
        },
        {
          id: 'ag-q42',
          number: 42,
          type: 'mcq',
          prompt: 'Select the best idiom for space (42):',
          points: 0.1,
          options: [
            { label: 'A', text: 'low blows' },
            { label: 'B', text: 'vested interests' },
            { label: 'C', text: 'red herrings' },
            { label: 'D', text: 'grey areas' },
          ],
          correctAnswer: 'A',
          acceptedAnswers: ['A'],
          hintVi: 'Thành ngữ chỉ những đòn tấn công bất công, hiểm ác, thiếu thượng võ (song hành với "heartlessness").',
          explanationVi:
            '"low blows" = những đòn chơi xấu, công kích hèn hạ/bất công (khớp ngữ cảnh "heartlessness... people who had hurt him"). "vested interests" = lợi ích nhóm; "red herrings" = thông tin đánh lạc hướng; "grey areas" = vùng xám → A.',
        },
        {
          id: 'ag-q43',
          number: 43,
          type: 'mcq',
          prompt: 'Select the best noun for space (43):',
          points: 0.1,
          options: [
            { label: 'A', text: 'smattering' },
            { label: 'B', text: 'trace' },
            { label: 'C', text: 'glimmer' },
            { label: 'D', text: 'particle' },
          ],
          correctAnswer: 'B',
          acceptedAnswers: ['B'],
          hintVi: 'Collocation đi với cảm xúc tiêu cực ("spite", "bitterness", "fear"): not a ___ of spite.',
          explanationVi:
            'Collocation chuẩn: "not a trace of spite" (không một chút dấu vết hằn học/ác ý nào trên gương mặt). "smattering" dùng cho kiến thức/ngôn ngữ ít ỏi; "glimmer" dùng cho hope/light → B.',
        },
        {
          id: 'ag-q44',
          number: 44,
          type: 'mcq',
          prompt: 'Select the best phrasal verb for space (44):',
          points: 0.1,
          options: [
            { label: 'A', text: 'measure up to' },
            { label: 'B', text: 'run up against' },
            { label: 'C', text: 'brush up on' },
            { label: 'D', text: 'stick up for' },
          ],
          correctAnswer: 'D',
          acceptedAnswers: ['D'],
          hintVi: 'Phrasal verb mang nghĩa "bảo vệ lập trường / niềm tin của mình".',
          explanationVi:
            '"stick up for his beliefs" = kiên quyết bảo vệ niềm tin/quan điểm của mình (trên bình diện lý lẽ chứ không phải cãi vã cá nhân) → D.',
        },
        {
          id: 'ag-q45',
          number: 45,
          type: 'mcq',
          prompt: 'Select the best adjective for space (45):',
          points: 0.1,
          options: [
            { label: 'A', text: 'impeccable' },
            { label: 'B', text: 'impeachable' },
            { label: 'C', text: 'imperishable' },
            { label: 'D', text: 'impregnable' },
          ],
          correctAnswer: 'A',
          acceptedAnswers: ['A'],
          hintVi: 'Tính từ diễn tả sự tự cho mình là "hoàn hảo không tì vết" của nhóm thượng lưu tự mãn ("priggishness", "select few").',
          explanationVi:
            '"impeccable" = hoàn hảo, chuẩn mực không tì vết (họ tự coi mình hoàn hảo hơn hẳn anh ta vốn xuất thân khiêm tốn). "impeachable" = đáng bị luận tội/nghi ngờ; "imperishable" = bất diệt; "impregnable" = bất khả xâm phạm (pháo đài) → A.',
        },
      ],
    },
    {
      id: 'lang-part-3',
      title: 'Part 3 — Contextual Word Formation (Word Box)',
      subtitle: 'Questions 46–50 (1.0 point · 0.2 pt/correct answer)',
      instructions:
        'Complete the passage by filling in each space with ONE of the words given in the box in its CORRECT FORM. There are FOUR extra words, and (0) biological (from BIOLOGY) has been done as an example.',
      pointsLabel: '1.0 pt',
      passageTitle: 'Competition & Cooperation in Human History',
      passageSource: 'Adapted from Will & Ariel Durant, The Lessons of History',
      wordBox: ['BEAR', 'BIOLOGY', 'DISTANCE', 'PARTY', 'CULTURE', 'CIVIL', 'ELEPHANT', 'LAY', 'RUN', 'VOICE'],
      passageParagraphs: [
        'The first (0) biological lesson of history is that life is competition. Competition is not only the life of trade, it is the trade of life – peaceful when food abounds, violent when the mouths (46) ______________ the food. Animals eat one another without qualm; (47) ______________ men consume one another by due process of law. Cooperation is real, and increases with social development, but mostly because it is a tool and form of competition; we cooperate in our group – our family, community, club, church, party, “race,” or nation – in order to strengthen our group in its competition with other groups.',
        'Competing groups have the qualities of competing individuals: acquisitiveness, pugnacity, (48) ______________, pride. Our states, being ourselves multiplied, are what we are; they write our natures in bolder type, and do our good and evil on a(n) (49) ______________ scale. We are acquisitive, greedy, and pugnacious because our blood remembers millenniums through which our (50) ______________ had to chase and fight and kill in order to survive, and had to eat to their gastric capacity for fear they should not soon capture another feast. War is a nation’s way of eating. It promotes cooperation because it is the ultimate form of competition. Until our states become members of a large and effectively protective group, they will continue to act like individuals and families in the hunting stage.',
      ],
      questions: [
        {
          id: 'ag-q46',
          number: 46,
          type: 'input',
          maxWords: 1,
          prompt: '(46) peaceful when food abounds, violent when the mouths ______ the food.',
          placeholder: 'Dạng đúng của từ trong hộp...',
          points: 0.2,
          correctAnswer: 'outrun',
          acceptedAnswers: ['outrun'],
          hintVi: 'Gốc từ RUN + tiền tố OUT-: tăng nhanh hơn / vượt quá nguồn thức ăn.',
          explanationVi:
            'RUN → outrun (động từ số nhiều theo chủ ngữ "the mouths"): khi số miệng ăn tăng vượt quá lượng lương thực ("when the mouths outrun the food", trích nguyên tác Will Durant).',
        },
        {
          id: 'ag-q47',
          number: 47,
          type: 'input',
          maxWords: 1,
          prompt: '(47) Animals eat one another without qualm; ______ men consume one another by due process of law.',
          placeholder: 'Dạng đúng của từ trong hộp...',
          points: 0.2,
          correctAnswer: 'civilized / civilised',
          acceptedAnswers: ['civilized', 'civilised'],
          hintVi: 'Gốc từ CIVIL → tính từ đối lập với "Animals".',
          explanationVi:
            'CIVIL → civilized / civilised (con người văn minh — tạo phép đối lập châm biếm sâu sắc với "Animals": động vật ăn thịt nhau không chút đắn đo, còn con người văn minh nuốt chửng nhau thông qua trình tự pháp luật).',
        },
        {
          id: 'ag-q48',
          number: 48,
          type: 'input',
          maxWords: 1,
          prompt: '(48) Competing groups have the qualities of competing individuals: acquisitiveness, pugnacity, ______, pride.',
          placeholder: 'Dạng đúng của từ trong hộp...',
          points: 0.2,
          correctAnswer: 'partisanship',
          acceptedAnswers: ['partisanship'],
          hintVi: 'Gốc từ PARTY → danh từ trừu tượng chỉ tính bè phái / thiên vị phe nhóm.',
          explanationVi:
            'PARTY → partisanship (danh từ không đếm được, song song với acquisitiveness, pugnacity, pride: tính bè phái, cục bộ phe đảng).',
        },
        {
          id: 'ag-q49',
          number: 49,
          type: 'input',
          maxWords: 1,
          prompt: '(49) they write our natures in bolder type, and do our good and evil on a(n) ______ scale.',
          placeholder: 'Dạng đúng của từ trong hộp...',
          points: 0.2,
          correctAnswer: 'elephantine',
          acceptedAnswers: ['elephantine'],
          hintVi: 'Gốc từ ELEPHANT → tính từ bắt đầu bằng nguyên âm (khớp với mạo từ "a(n)") mang nghĩa "khổng lồ".',
          explanationVi:
            'ELEPHANT → elephantine ("on an elephantine scale" = ở quy mô khổng lồ, đồ sộ; khớp gợi ý mạo từ "a(n)").',
        },
        {
          id: 'ag-q50',
          number: 50,
          type: 'input',
          maxWords: 1,
          prompt: '(50) our blood remembers millenniums through which our ______ had to chase and fight and kill in order to survive...',
          placeholder: 'Dạng đúng của từ trong hộp...',
          points: 0.2,
          correctAnswer: 'forebears / forbears',
          acceptedAnswers: ['forebears', 'forbears'],
          hintVi: 'Gốc từ BEAR + tiền tố FORE- → danh từ số nhiều nghĩa là "tổ tiên".',
          explanationVi:
            'BEAR → forebears / forbears (danh từ số nhiều: tổ tiên của chúng ta qua hàng thiên niên kỷ săn bắt sinh tồn).',
        },
      ],
    },
    {
      id: 'lang-part-4',
      title: 'Part 4 — Academic Passage Error Correction',
      subtitle: 'Questions 51–55 (1.0 point · 0.2 pt/correct answer — order-insensitive)',
      instructions:
        'The passage below contains SIX grammatical/lexical mistakes. The first one, (0) on Line 1 (explode → exploded), has been identified. Identify the remaining FIVE mistakes in ANY order (0.1 pt for identifying the mistake + 0.1 pt for writing the accurate correction).',
      pointsLabel: '1.0 pt',
      passageTitle: 'The Clean Air Act & The Politics of Wildfire Smoke',
      passageSource: 'Adapted from Vox',
      exampleRow: {
        no: '0',
        line: '1',
        mistake: 'explode',
        correction: 'exploded',
      },
      numberedLines: [
        {
          lineNumber: 1,
          text: 'Pollution from cars, factories, and power plants had (0) explode in the boom years following World War II.',
        },
        {
          lineNumber: 2,
          text: 'Major US cities were routinely blanketed in falling ash, yellow smog, and a toxic “smaze” – that’s “smoke”',
        },
        {
          lineNumber: 3,
          text: '+ “haze” – that, during flare-up, killed dozens of people.',
        },
        {
          lineNumber: 4,
          text: 'The Clean Air Act spurred early research into monitoring and control, consequently, and laid the',
        },
        {
          lineNumber: 5,
          text: 'groundwork for an ambitious federal regulatory system that sets limits on polluters. Over the next 50 years,',
        },
        {
          lineNumber: 6,
          text: 'those efforts significantly slashed US air pollution and, according to some estimates, prevented hundreds of',
        },
        {
          lineNumber: 7,
          text: 'thousands of premature deaths. The effort was so successful, in fact, that many Americans no longer',
        },
        {
          lineNumber: 8,
          text: 'remember a time when cities like New York regularly looked like this.',
        },
        {
          lineNumber: 9,
          text: 'But the news here isn’t all good. After decades of progress, some air pollutants – like the fine particle matter',
        },
        {
          lineNumber: 10,
          text: 'released by wildfires – have experienced year-to-year increases. And the politics of addressing climate',
        },
        {
          lineNumber: 11,
          text: 'change, which makes wildfires larger and more intense, is far thornier than the politics of cleaning up car',
        },
        {
          lineNumber: 12,
          text: 'tailpipes or smokestacks.',
        },
      ],
      errorCorrectionPool: [
        { line: 3, mistake: 'flare-up', corrections: ['flare-ups'] },
        { line: 4, mistake: 'consequently', corrections: ['however', 'nevertheless'] },
        { line: 5, mistake: 'sets', corrections: ['set'] },
        { line: 9, mistake: 'particle', corrections: ['particulate'] },
        { line: 11, mistake: 'is', corrections: ['are'] },
      ],
      questions: [
        {
          id: 'ag-q51',
          number: 51,
          type: 'error-correction',
          prompt: 'Mistake #1 (Enter Line number, Mistake word, and Correction — any order across Q51–55):',
          points: 0.2,
          correctAnswer: 'Line 3: flare-up → flare-ups',
          hintVi: 'Kiểm tra danh từ đếm được số ít đứng sau giới từ "during" ở dòng 3 mà không có mạo từ.',
          explanationVi:
            'Line 3: flare-up → flare-ups ("flare-up" là danh từ đếm được; sau "during" không có mạo từ a/the và chỉ các đợt bùng phát lặp lại nên phải dùng số nhiều "flare-ups").',
        },
        {
          id: 'ag-q52',
          number: 52,
          type: 'error-correction',
          prompt: 'Mistake #2 (Enter Line number, Mistake word, and Correction — any order across Q51–55):',
          points: 0.2,
          correctAnswer: 'Line 4: consequently → however / nevertheless',
          hintVi: 'Kiểm tra trạng từ liên kết ở dòng 4 nối giữa thảm họa ô nhiễm chết người và sự ra đời của Đạo luật Không khí Sạch.',
          explanationVi:
            'Line 4: consequently → however / nevertheless (Câu chuyển hướng tương phản tích cực đối lập với tình trạng ô nhiễm nặng ở đoạn trước, không phải quan hệ kết quả xuôi "consequently").',
        },
        {
          id: 'ag-q53',
          number: 53,
          type: 'error-correction',
          prompt: 'Mistake #3 (Enter Line number, Mistake word, and Correction — any order across Q51–55):',
          points: 0.2,
          correctAnswer: 'Line 5: sets → set',
          hintVi: 'Kiểm tra sự hòa hợp thì quá khứ ở dòng 5 ("spurred... and laid the groundwork for a system that...").',
          explanationVi:
            'Line 5: sets → set (Toàn bộ chuỗi sự kiện lịch sử đi với "spurred" và "laid", tiếp nối bởi "Over the next 50 years, those efforts significantly slashed...", nên động từ trong mệnh đề quan hệ ở quá khứ đơn là "set").',
        },
        {
          id: 'ag-q54',
          number: 54,
          type: 'error-correction',
          prompt: 'Mistake #4 (Enter Line number, Mistake word, and Correction — any order across Q51–55):',
          points: 0.2,
          correctAnswer: 'Line 9: particle → particulate',
          hintVi: 'Thuật ngữ khoa học môi trường chuẩn cho "bụi mịn PM2.5" ở dòng 9: "fine ___ matter".',
          explanationVi:
            'Line 9: particle → particulate (Thuật ngữ chuyên ngành chuẩn chỉ vật chất dạng hạt/bụi mịn là "fine particulate matter" — viết tắt PM).',
        },
        {
          id: 'ag-q55',
          number: 55,
          type: 'error-correction',
          prompt: 'Mistake #5 (Enter Line number, Mistake word, and Correction — any order across Q51–55):',
          points: 0.2,
          correctAnswer: 'Line 11: is → are',
          hintVi: 'Chú ý danh từ "the politics of..." khi mang nghĩa "các vấn đề/toan tính chính trị cụ thể" ở dòng 11.',
          explanationVi:
            'Line 11: is → are (Khi "politics" chỉ ngành khoa học chính trị nói chung thì chia số ít, nhưng khi đi kèm mạo từ và cụm giới từ cụ thể "the politics of addressing climate change" mang nghĩa các hoạt động/tranh chấp chính trị xoay quanh một vấn đề thì chia động từ số nhiều "are").',
        },
      ],
    },
  ],
};

export const AN_GIANG_WRITING_SECTION: ExamSection = {
  id: 'sec-writing',
  code: 'III',
  title: 'III. WRITING',
  pointsLabel: '5.0 points · Part 1 (2.0 pts) + Part 2 (3.0 pts)',
  description:
    'Academic Data Synthesis (150–200 words) and Persuasive Critical Essay (at least 300 words) graded on official NEC criteria.',
  parts: [
    {
      id: 'writing-part-1',
      title: 'Part 1 — Demographic Table Synthesis (2019 vs. 2100 Projections)',
      subtitle: '2.0 points · Recommended length: 150–200 words',
      instructions:
        'The table below provides information about the top ten countries with the largest population in 2019 and projected figures for 2100. Summarize the information by selecting and reporting the main features, and make comparisons where relevant. You should write between 150 and 200 words.',
      pointsLabel: '2.0 pts',
      passageTitle: 'Top 10 Most Populous Countries: 2019 vs. 2100 Projections',
      passageSource: 'Adapted from United Nations, World Population Prospects 2019',
      populationTable: [
        { rank: 1, country2019: 'China', pop2019: '1,439', country2100: 'India', pop2100: '1,551' },
        { rank: 2, country2019: 'India', pop2019: '1,380', country2100: 'China', pop2100: '941' },
        { rank: 3, country2019: 'USA', pop2019: '331', country2100: 'Nigeria', pop2100: '730' },
        { rank: 4, country2019: 'Indonesia', pop2019: '274', country2100: 'USA', pop2100: '478' },
        { rank: 5, country2019: 'Pakistan', pop2019: '221', country2100: 'Pakistan', pop2100: '316' },
        { rank: 6, country2019: 'Brazil', pop2019: '213', country2100: 'D.R. Congo', pop2100: '296' },
        { rank: 7, country2019: 'Nigeria', pop2019: '206', country2100: 'Indonesia', pop2100: '292' },
        { rank: 8, country2019: 'Bangladesh', pop2019: '165', country2100: 'Ethiopia', pop2100: '212' },
        { rank: 9, country2019: 'Russia', pop2019: '146', country2100: 'Tanzania', pop2100: '178' },
        { rank: 10, country2019: 'Mexico', pop2019: '129', country2100: 'Brazil', pop2100: '177' },
      ],
      questions: [
        {
          id: 'ag-writing-1',
          number: 106,
          type: 'writing',
          writingType: 'table-report',
          minWords: 150,
          targetWordsLabel: '150–200 words',
          prompt:
            'Write a 150–200 word academic summary comparing the top ten countries by population in 2019 with the UN projected rankings and figures for 2100.',
          points: 2.0,
          rubricCriteria: [
            'Contents (1.5 pts): Giới thiệu bảng số liệu, nêu đặc điểm nổi bật (Overview), chọn lọc số liệu tiêu biểu và so sánh hợp lý.',
            'Language Use (0.5 pt): Từ vựng học thuật & cấu trúc dự báo đa dạng, chính xác, liên kết mạch lạc.',
          ],
          sampleOutlineVi:
            '• Mở bài (1 câu): Paraphrase đề bài (so sánh 10 quốc gia đông dân nhất năm 2019 và dự báo năm 2100 theo Liên Hợp Quốc).\n• Tổng quan / Overview (2 câu): (1) Ấn Độ vượt Trung Quốc chiếm vị trí số 1, trong khi dân số Trung Quốc giảm mạnh gần 500 triệu người; (2) Sự trỗi dậy mạnh mẽ của châu Phi (Nigeria lên hạng 3, D.R. Congo, Ethiopia, Tanzania lọt top 10 thay thế Bangladesh, Nga, Mexico).\n• Thân bài 1 — Nhóm dẫn đầu & các nước giữ vững vị thế: Ấn Độ (1,380M → 1,551M) soán ngôi Trung Quốc (1,439M → 941M); Mỹ (331M → 478M, lùi xuống hạng 4), Pakistan giữ nguyên hạng 5 (221M → 316M).\n• Thân bài 2 — Sự dịch chuyển địa lý (Châu Phi tăng vọt vs. các nước tụt hạng/rời bảng): Nigeria tăng gấp hơn 3.5 lần (206M → 730M, từ hạng 7 lên hạng 3); D.R. Congo (296M), Ethiopia (212M), Tanzania (178M) gia nhập top 10; Brazil giảm từ 213M xuống 177M (hạng 6 → 10), còn Bangladesh, Nga và Mexico rời khỏi top 10.',
          modelAnswer:
            'The table compares the ten most populous nations in 2019 with United Nations demographic projections for the year 2100. Overall, global population leadership is forecast to shift dramatically toward South Asia and Sub-Saharan Africa, with India overtaking China at the summit and three African nations entering the top ten in place of Bangladesh, Russia, and Mexico.\n\nIn 2019, China and India dominated global demographics at 1,439 million and 1,380 million respectively, towering over the third-ranked United States (331 million). By 2100, however, India’s population is projected to peak at 1,551 million, whereas China’s is expected to contract by roughly a third to 941 million, relegating it to second place. Meanwhile, Nigeria is predicted to experience the most dramatic surge among existing entrants, more than tripling from 206 million (seventh) to 730 million to claim third position ahead of the United States (478 million). Pakistan will retain fifth place, rising from 221 million to 316 million.\n\nFurther down the rankings, Indonesia will edge up from 274 million to 292 million while slipping from fourth to seventh, and Brazil will decline from 213 million to 177 million (tenth). Conversely, rapid African growth will propel D.R. Congo (296 million), Ethiopia (212 million), and Tanzania (178 million) into the top ten.',
          explanationVi:
            'Bài mẫu đạt chuẩn 1.9–2.0/2.0 điểm theo Hướng dẫn chấm NEC: kiểm soát độ dài gọn gàng, nêu rõ xu hướng đảo ngôi Ấn Độ – Trung Quốc, bước nhảy vọt của Nigeria (206M → 730M) và sự thay máu 3 đại diện mới từ châu Phi.',
        },
      ],
    },
    {
      id: 'writing-part-2',
      title: 'Part 2 — Argumentative Essay: "The Right to Be Forgotten"',
      subtitle: '3.0 points · Minimum length: 300 words',
      instructions:
        'Write an essay of at least 300 words on the topic below. Provide specific reasons and examples to support your answer.',
      pointsLabel: '3.0 pts',
      passageTitle: 'Digital Memory, Personal Autonomy & The Public Interest',
      passageParagraphs: [
        '"The right to be forgotten" refers to the principle that individuals should have the right to restrict long-term public access to information about their past in the digital environment.',
        'Some argue that this right is essential for protecting personal autonomy, supporting rehabilitation, and allowing individuals to redefine their identity. Others contend that preserving an accurate digital record is vital to historical integrity, public accountability, and freedom of information. A third perspective maintains that although individuals should be protected from unfair or disproportionate reputational harm, such protection should not override a compelling public interest.',
        'Which view(s) do you agree with? Provide specific reasons and examples to support your answer.',
      ],
      questions: [
        {
          id: 'ag-writing-2',
          number: 107,
          type: 'writing',
          writingType: 'essay',
          minWords: 300,
          targetWordsLabel: 'At least 300 words (320–420 recommended)',
          prompt:
            'Which view(s) on "the right to be forgotten" do you agree with? Support your position with well-developed arguments and concrete examples.',
          points: 3.0,
          rubricCriteria: [
            'Task Achievement (1.0 pt): Giải quyết trọn vẹn cả 3 góc nhìn trong đề, xác lập lập trường sắc bén kèm lý lẽ và dẫn chứng thuyết phục.',
            'Organisation (1.0 pt): Bố cục học thuật chặt chẽ (Mở bài thesis rõ ràng, Thân bài phát triển luận điểm tầng bậc, Kết bài đúc kết).',
            'Language Use (1.0 pt): Từ vựng C1–C2 chính xác (jurisprudence, proportionality, digital permanence, rehabilitation), cú pháp linh hoạt.',
          ],
          sampleOutlineVi:
            '• Mở bài: Đặt bối cảnh kỷ nguyên lưu trữ số vĩnh viễn ("digital permanence"); giới thiệu cuộc tranh luận quanh "the right to be forgotten" và khẳng định đồng tình với quan điểm thứ ba — nguyên tắc cân bằng tương xứng (proportionality) giữa quyền phục hồi danh dự cá nhân và lợi ích công cộng thiết yếu.\n• Thân bài 1 — Giá trị nhân văn của quyền được lãng quên đối với cá nhân bình thường: Internet biến những sai lầm tuổi trẻ, khoản nợ cũ đã thanh toán hay thông tin lỗi thời thành "bản án chung thân kỹ thuật số", cản trở tái hòa nhập (rehabilitation) và quyền tự quyết bản sắc.\n• Thân bài 2 — Ranh giới không thể xâm phạm của lợi ích công cộng & trách nhiệm giải trình: Nếu áp dụng tuyệt đối, chính trị gia tham nhũng, tội phạm tài chính hay bác sĩ vi phạm đạo đức có thể tẩy trắng hồ sơ ("whitewash public records"), xâm hại tự do thông tin và tính toàn vẹn lịch sử.\n• Thân bài 3 — Cơ chế phân xử theo nguyên tắc tương xứng (quan điểm thứ 3): Phân biệt giữa "thông tin đời tư lỗi thời của công dân thường" (cần gỡ khỏi chỉ mục tìm kiếm - de-indexing, vẫn giữ lưu trữ báo chí gốc) với "hành vi liên quan tới quyền lực công và an toàn xã hội".\n• Kết bài: Khẳng định lại quan điểm thứ ba là khuôn khổ pháp lý công bằng và bền vững nhất.',
          modelAnswer:
            'In an era defined by algorithmic indexing and near-infinite digital storage, human memory has been inverted: whereas forgetting was once the default and remembering required deliberate effort, the modern internet preserves every digital footprint indefinitely. Against this backdrop, "the right to be forgotten" has emerged as one of the most fiercely contested principles in digital governance. While both absolute privacy advocates and uncompromising free-speech defenders raise valid concerns, I firmly endorse the third perspective: individuals deserve robust protection against disproportionate, lingering reputational harm, provided such protection never eclipses a compelling public interest.\n\nOn the one hand, granting ordinary citizens a mechanism to restrict outdated or irrelevant personal records is indispensable to human dignity and rehabilitation. Legal systems worldwide recognise spent convictions precisely because society benefits when former offenders or bankrupt individuals can reintegrate as productive citizens. Yet unrestricted search-engine visibility turns minor youthful indiscretions, resolved financial debts, or non-consensual disclosures into permanent digital stigmas. When an applicant’s decade-old mistake appears at the top of every employer’s search results, personal autonomy and the capacity for moral growth are severely undermined.\n\nOn the other hand, treating the right to erasure as absolute would gravely endanger public accountability, historical integrity, and freedom of information. Democratic oversight relies upon an unvarnished public archive. If public officials, corporate executives convicted of fraud, or licensed professionals guilty of malpractice could compel platforms to scrub uncomfortable truths from digital reach, the right to be forgotten would swiftly degenerate into an instrument of censorship and historical revisionism.\n\nConsequently, the third perspective—anchored in the legal doctrine of proportionality—offers the only coherent resolution. Under landmark frameworks such as European de-indexing jurisprudence, search engines remove links to obsolete private data upon valid request while leaving original journalistic archives intact, and systematically reject requests involving public figures, ongoing civic risk, or criminal abuse of office. By weighing the severity of private harm against society’s right to know, this calibrated approach safeguards individual renewal without compromising the collective memory upon which accountable democracies depend.',
          explanationVi:
            'Bài luận mẫu C2 (~345 từ) phân tích trọn vẹn 3 góc nhìn trong đề và bảo vệ thuyết phục quan điểm cân bằng (proportionality), phân biệt rõ giữa de-indexing (gỡ chỉ mục tìm kiếm cho cá nhân thường) và bảo toàn kho lưu trữ báo chí/lợi ích công cộng.',
        },
      ],
    },
  ],
};
