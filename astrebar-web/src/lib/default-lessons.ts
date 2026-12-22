export interface PracticeQuestion {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface PracticeLessonLocale {
  title: string;
  subtitle: string;
  summaryTitle: string;
  summaryText: string;
  questions: PracticeQuestion[];
}

export interface PracticeLesson {
  id: string;
  en: PracticeLessonLocale;
  th: PracticeLessonLocale;
}

export const DEFAULT_PRACTICE_LESSONS: PracticeLesson[] = [
  {
    id: "lesson-1",
    en: {
      title: "Lesson 1: Analytical Number Series & General Ability",
      subtitle: "General Ability • 10 Questions",
      summaryTitle: "Core Concept: Patterns, Ratios, Speed & Logic",
      summaryText: "When numbers grow steadily without sudden jumps, check first- and second-level differences or multiply-and-add patterns. For word problems, convert units consistently before solving speed, percentage, work-rate, or set equations.",
      questions: [
        { q: "Find the next number in the sequence: 4, 9, 19, 39, 79, ___", options: ["119", "149", "159", "169"], answer: 2, explanation: "Each term doubles the previous term and adds 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79, so (79×2)+1 = 159." },
        { q: "A training vehicle travels 120 km in 1 hour 30 minutes. What is its average speed in km/h?", options: ["75 km/h", "80 km/h", "85 km/h", "90 km/h"], answer: 1, explanation: "1 hour 30 minutes = 1.5 hours. Average speed = 120 km ÷ 1.5 hours = 80 km/h." },
        { q: "A training backpack originally costs 2,400 THB and is discounted by 15%. What is the sale price?", options: ["1,960 THB", "2,040 THB", "2,100 THB", "2,160 THB"], answer: 1, explanation: "15% of 2,400 = 360 THB. Sale price = 2,400 − 360 = 2,040 THB." },
        { q: "A cadet platoon has two squads in a ratio of 5 : 3. If there are 40 cadets in total, how many are in the smaller squad?", options: ["12", "15", "18", "25"], answer: 1, explanation: "Total parts = 5 + 3 = 8. Smaller squad = (3 ÷ 8) × 40 = 15 cadets." },
        { q: "Find the next number in the sequence: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "The differences between consecutive terms increase by 2 each step: +3, +5, +7, +9, +11. So 27 + 11 = 38." },
        { q: "If 3x + 7 = 28, what is the value of 2x − 4?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21, so x = 7. Substituting into 2x − 4 gives 2(7) − 4 = 10." },
        { q: "Cadet A can complete a report in 6 hours, and Cadet B can complete it in 3 hours. Working together, how long will they take?", options: ["1.5 hours", "2 hours", "2.5 hours", "3 hours"], answer: 1, explanation: "Combined rate = 1/6 + 1/3 = 3/6 = 1/2 report per hour, so together they take 2 hours." },
        { q: "Exam applicants increased from 500 last year to 625 this year. What is the percentage increase?", options: ["15%", "20%", "25%", "30%"], answer: 2, explanation: "% Change = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%." },
        { q: "Five fitness test scores are 72, 78, 84, 86, and 80. What is the arithmetic mean?", options: ["78", "80", "82", "84"], answer: 1, explanation: "Sum = 72 + 78 + 84 + 86 + 80 = 400. Mean = 400 ÷ 5 = 80." },
        { q: "Out of 50 cadets, 30 passed Swimming, 28 passed Running, and 10 passed both. How many passed neither?", options: ["2", "4", "8", "12"], answer: 0, explanation: "Passed at least one = 30 + 28 − 10 = 48. Therefore, passed neither = 50 − 48 = 2." }
      ]
    },
    th: {
      title: "บทที่ 1: อนุกรมตัวเลขและความสามารถทั่วไป",
      subtitle: "ความสามารถทั่วไป • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: อนุกรม อัตราส่วน ความเร็ว และตรรกะ",
      summaryText: "เมื่อตัวเลขเพิ่มขึ้นอย่างสม่ำเสมอให้หาผลต่างชั้นที่ 1–2 หรือรูปแบบคูณแล้วบวก ส่วนโจทย์ปัญหาให้แปลงหน่วยให้ตรงกันก่อนคำนวณความเร็ว ร้อยละ อัตราการทำงาน หรือโจทย์เซต",
      questions: [
        { q: "จงหาตัวเลขถัดไปในอนุกรม: 4, 9, 19, 39, 79, ___", options: ["119", "149", "159", "169"], answer: 2, explanation: "แต่ละพจน์เกิดจากการนำพจน์ก่อนหน้าคูณ 2 แล้วบวก 1: (4×2)+1 = 9, (9×2)+1 = 19, (19×2)+1 = 39, (39×2)+1 = 79 ดังนั้น (79×2)+1 = 159" },
        { q: "รถฝึกภาคสนามแล่นได้ระยะทาง 120 กิโลเมตร ในเวลา 1 ชั่วโมง 30 นาที ความเร็วเฉลี่ยของรถคันนี้คือกี่กิโลเมตรต่อชั่วโมง?", options: ["75 กม./ชม.", "80 กม./ชม.", "85 กม./ชม.", "90 กม./ชม."], answer: 1, explanation: "1 ชั่วโมง 30 นาที = 1.5 ชั่วโมง ดังนั้น ความเร็วเฉลี่ย = 120 กม. ÷ 1.5 ชม. = 80 กม./ชม." },
        { q: "เป้สนามราคาปกติ 2,400 บาท ลดราคา 15% จะต้องจ่ายเงินกี่บาท?", options: ["1,960 บาท", "2,040 บาท", "2,100 บาท", "2,160 บาท"], answer: 1, explanation: "ส่วนลด 15% ของ 2,400 = 360 บาท ราคาหลังหักส่วนลด = 2,400 − 360 = 2,040 บาท" },
        { q: "หมวดนักเรียนเตรียมทหารแบ่งเป็นสองหมู่ในอัตราส่วน 5 : 3 หากมีนักเรียนทั้งหมด 40 คน หมู่เล็กมีกี่คน?", options: ["12 คน", "15 คน", "18 คน", "25 คน"], answer: 1, explanation: "อัตราส่วนรวม = 5 + 3 = 8 ส่วน หมู่เล็ก = (3 ÷ 8) × 40 = 15 คน" },
        { q: "จงหาตัวเลขถัดไปในอนุกรม: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "ผลต่างระหว่างพจน์ติดกันเพิ่มขึ้นทีละ 2 คือ +3, +5, +7, +9, +11 ดังนั้น 27 + 11 = 38" },
        { q: "ถ้า 3x + 7 = 28 แล้วค่าของ 2x − 4 เท่ากับข้อใด?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21 จะได้ x = 7 นำไปแทนค่าใน 2x − 4 = 2(7) − 4 = 10" },
        { q: "นักเรียน ก ทำรายงานเสร็จใน 6 ชั่วโมง นักเรียน ข ทำเสร็จใน 3 ชั่วโมง หากช่วยกันทำจะเสร็จในกี่ชั่วโมง?", options: ["1.5 ชั่วโมง", "2 ชั่วโมง", "2.5 ชั่วโมง", "3 ชั่วโมง"], answer: 1, explanation: "อัตรารวมต่อชั่วโมง = 1/6 + 1/3 = 3/6 = 1/2 งาน/ชม. ดังนั้นช่วยกันทำจะใช้เวลา 2 ชั่วโมง" },
        { q: "จำนวนผู้สมัครสอบเพิ่มขึ้นจาก 500 คน ในปีก่อน เป็น 625 คน ในปีนี้ คิดเป็นเพิ่มขึ้นกี่เปอร์เซ็นต์?", options: ["15%", "20%", "25%", "30%"], answer: 2, explanation: "ร้อยละที่เพิ่มขึ้น = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%" },
        { q: "คะแนนทดสอบสมรรถภาพ 5 ครั้ง คือ 72, 78, 84, 86 และ 80 คะแนนเฉลี่ยคือข้อใด?", options: ["78", "80", "82", "84"], answer: 1, explanation: "ผลรวม = 72 + 78 + 84 + 86 + 80 = 400 ค่าเฉลี่ย = 400 ÷ 5 = 80" },
        { q: "จากผู้เข้าสอบ 50 คน สอบผ่านว่ายน้ำ 30 คน สอบผ่านวิ่ง 28 คน และผ่านทั้งสองอย่าง 10 คน จะมีคนที่ไม่ผ่านทั้งสองอย่างกี่คน?", options: ["2 คน", "4 คน", "8 คน", "12 คน"], answer: 0, explanation: "ผู้ที่ผ่านอย่างน้อยหนึ่งอย่าง = 30 + 28 − 10 = 48 คน ดังนั้นไม่ผ่านทั้งสองอย่าง = 50 − 48 = 2 คน" }
      ]
    }
  },
  {
    id: "lesson-2",
    en: {
      title: "Lesson 2: Physics & Mechanics Fundamentals",
      subtitle: "Physics • 10 Questions",
      summaryTitle: "Core Concept: Kinematics, Forces, Energy, Electricity & Fluids",
      summaryText: "Master high-weight Armed Forces Prep Cadet physics concepts: uniform acceleration equations (SUVAT), Newton's laws, work-energy theorem, hydrostatic pressure, Ohm's law, projectile motion, and wave speed.",
      questions: [
        { q: "A car accelerates uniformly from rest at 3 m/s² for 4 seconds. What is its final velocity?", options: ["6 m/s", "9 m/s", "12 m/s", "16 m/s"], answer: 2, explanation: "Using v = u + at: v = 0 + (3)(4) = 12 m/s." },
        { q: "An object of mass 5 kg is pushed with a net force of 20 N on a frictionless surface. What is its acceleration?", options: ["2 m/s²", "4 m/s²", "5 m/s²", "10 m/s²"], answer: 1, explanation: "By Newton's Second Law (F = ma): a = F ÷ m = 20 ÷ 5 = 4 m/s²." },
        { q: "What is the kinetic energy of a 2 kg ball moving at a speed of 6 m/s?", options: ["12 J", "18 J", "24 J", "36 J"], answer: 3, explanation: "Ek = ½mv² = ½(2)(6²) = 36 Joules." },
        { q: "A ball is thrown straight upward with an initial speed of 20 m/s (use g = 10 m/s²). What is its maximum height?", options: ["10 m", "15 m", "20 m", "40 m"], answer: 2, explanation: "At maximum height v = 0. Using v² = u² − 2gH: 0 = 400 − 20H, so H = 20 m." },
        { q: "A constant horizontal force of 15 N moves a crate 8 m in the direction of the force. How much work is done?", options: ["60 J", "90 J", "120 J", "150 J"], answer: 2, explanation: "Work W = F·s = 15 × 8 = 120 Joules." },
        { q: "A resistor of 6 Ω is connected across a 12 V battery. What is the electric current flowing through it?", options: ["0.5 A", "2 A", "6 A", "18 A"], answer: 1, explanation: "By Ohm's Law (V = IR): I = V ÷ R = 12 ÷ 6 = 2 Amperes." },
        { q: "Two 4 Ω resistors are connected in parallel. What is their equivalent resistance?", options: ["1 Ω", "2 Ω", "4 Ω", "8 Ω"], answer: 1, explanation: "For identical resistors in parallel: Req = R ÷ n = 4 ÷ 2 = 2 Ω." },
        { q: "A sound wave has a frequency of 500 Hz and a wavelength of 0.68 m. What is its speed?", options: ["340 m/s", "300 m/s", "250 m/s", "170 m/s"], answer: 0, explanation: "Using v = fλ: v = 500 × 0.68 = 340 m/s." },
        { q: "What is the gauge pressure at a depth of 5 m below the surface of freshwater (ρ = 1,000 kg/m³, g = 10 m/s²)?", options: ["5,000 Pa", "10,000 Pa", "50,000 Pa", "100,000 Pa"], answer: 2, explanation: "Hydrostatic gauge pressure P = ρgh = 1,000 × 10 × 5 = 50,000 Pa (50 kPa)." },
        { q: "A machine lifts a 10 kg box vertically by 4 m in 2 seconds (use g = 10 m/s²). What is its average power output?", options: ["100 W", "200 W", "400 W", "800 W"], answer: 1, explanation: "Work W = mgh = 10 × 10 × 4 = 400 J. Power P = W ÷ t = 400 ÷ 2 = 200 Watts." }
      ]
    },
    th: {
      title: "บทที่ 2: ฟิสิกส์และกลศาสตร์พื้นฐาน",
      subtitle: "ฟิสิกส์ • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: การเคลื่อนที่ แรง พลังงาน ไฟฟ้า และของไหล",
      summaryText: "ทบทวนสูตรฟิสิกส์ที่ออกสอบเตรียมทหารเป็นประจำ ได้แก่ สมการการเคลื่อนที่ความเร่งคงที่ กฎนิวตัน งาน-พลังงาน ความดันของไหล กฎของโอห์ม คลื่น และกำลัง",
      questions: [
        { q: "รถยนต์เริ่มเคลื่อนที่จากหยุดนิ่งด้วยความเร่งคงที่ 3 m/s² เป็นเวลา 4 วินาที ความเร็วปลายเท่ากับเท่าใด?", options: ["6 m/s", "9 m/s", "12 m/s", "16 m/s"], answer: 2, explanation: "จากสูตร v = u + at จะได้ v = 0 + (3)(4) = 12 m/s" },
        { q: "ออกแรงลัพธ์ 20 N ผลักวัตถุมวล 5 kg บนพื้นไร้ความเสียดทาน วัตถุจะมีความเร่งเท่าใด?", options: ["2 m/s²", "4 m/s²", "5 m/s²", "10 m/s²"], answer: 1, explanation: "จากกฎข้อที่ 2 ของนิวตัน F = ma จะได้ a = F ÷ m = 20 ÷ 5 = 4 m/s²" },
        { q: "ลูกบอลมวล 2 kg เคลื่อนที่ด้วยอัตราเร็ว 6 m/s จะมีพลังงานจลน์เท่าใด?", options: ["12 J", "18 J", "24 J", "36 J"], answer: 3, explanation: "จากสูตร Ek = ½mv² จะได้ Ek = ½(2)(6²) = 36 จูล" },
        { q: "โยนลูกบอลขึ้นในแนวดิ่งด้วยความเร็วต้น 20 m/s (กำหนด g = 10 m/s²) ลูกบอลจะขึ้นไปได้สูงสุดกี่เมตร?", options: ["10 m", "15 m", "20 m", "40 m"], answer: 2, explanation: "ที่จุดสูงสุด v = 0 ใช้สูตร v² = u² − 2gH จะได้ 0 = 400 − 20H ดังนั้น H = 20 เมตร" },
        { q: "ออกแรงคงที่ 15 N ในแนวระดับผลักกล่องให้เคลื่อนที่ไปตามแนวแรงได้ระยะทาง 8 m เกิดงานเท่าใด?", options: ["60 J", "90 J", "120 J", "150 J"], answer: 2, explanation: "จากสูตรงาน W = F·s จะได้ W = 15 × 8 = 120 จูล" },
        { q: "นำตัวต้านทาน 6 Ω ต่อคร่อมแบตเตอรี่ 12 V จะมีกระแสไฟฟ้าไหลผ่านกี่แอมแปร์?", options: ["0.5 A", "2 A", "6 A", "18 A"], answer: 1, explanation: "จากกฎของโอห์ม V = IR จะได้ I = V ÷ R = 12 ÷ 6 = 2 แอมแปร์" },
        { q: "นำตัวต้านทานขนาด 4 Ω จำนวน 2 ตัว มาต่อแบบขนาน จะได้ความต้านทานรวมเท่าใด?", options: ["1 Ω", "2 Ω", "4 Ω", "8 Ω"], answer: 1, explanation: "ตัวต้านทานเท่ากันต่อขนาน ใช้ Req = R ÷ n = 4 ÷ 2 = 2 Ω" },
        { q: "คลื่นเสียงมีความถี่ 500 Hz และความยาวคลื่น 0.68 m อัตราเร็วของเสียงเท่ากับเท่าใด?", options: ["340 m/s", "300 m/s", "250 m/s", "170 m/s"], answer: 0, explanation: "จากสูตร v = fλ จะได้ v = 500 × 0.68 = 340 m/s" },
        { q: "จงหาความดันเกจที่ความลึก 5 m ใต้ผิวน้ำจืด (กำหนด ρ = 1,000 kg/m³, g = 10 m/s²)", options: ["5,000 Pa", "10,000 Pa", "50,000 Pa", "100,000 Pa"], answer: 2, explanation: "จากสูตรความดันของไหล P = ρgh = 1,000 × 10 × 5 = 50,000 Pa (50 kPa)" },
        { q: "เครื่องจักรยกกล่องมวล 10 kg ขึ้นในแนวดิ่งสูง 4 m ภายในเวลา 2 วินาที (g = 10 m/s²) มีกำลังเฉลี่ยกี่วัตต์?", options: ["100 W", "200 W", "400 W", "800 W"], answer: 1, explanation: "งาน W = mgh = 10 × 10 × 4 = 400 J ดังนั้นกำลัง P = W ÷ t = 400 ÷ 2 = 200 วัตต์" }
      ]
    }
  },
  {
    id: "lesson-3",
    en: {
      title: "Lesson 3: English Grammar & Usage",
      subtitle: "English • 10 Questions",
      summaryTitle: "Core Concept: Conditionals, Tenses, Agreement & Usage",
      summaryText: "Uniformed service English exams heavily test If-Clauses (Types 1–3), tense sequencing, subject-verb agreement ('Each of', 'Neither...nor'), passive voice, gerunds, vocabulary, and polite conversation.",
      questions: [
        { q: "If I ___ the commanding officer, I would improve the training schedule immediately.", options: ["am", "was", "were", "have been"], answer: 2, explanation: "If-Clause Type 2 (unreal present) uses 'were' for all subjects in formal exam English: 'If I were..., I would + V.inf'." },
        { q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.", options: ["are", "is", "were", "have"], answer: 1, explanation: "'Each of + plural noun' takes a singular verb ('is'), because the head subject is 'Each'." },
        { q: "By the time the rescue unit arrived, the civilians ___ to higher ground.", options: ["move", "have moved", "had moved", "will move"], answer: 2, explanation: "An action completed before another past action ('arrived') requires Past Perfect ('had + V.3')." },
        { q: "The official exam results ___ announced on the website tomorrow morning.", options: ["will", "will be", "are being", "have been"], answer: 1, explanation: "Future Passive Voice uses 'will be + V.3' because the results receive the action of being announced." },
        { q: "She is responsible ___ coordinating the morning physical drill.", options: ["at", "with", "for", "on"], answer: 2, explanation: "The correct adjective-preposition collocation is 'responsible for + noun / V-ing'." },
        { q: "If the patrol had arrived five minutes earlier, they ___ the suspect.", options: ["caught", "will catch", "would catch", "would have caught"], answer: 3, explanation: "If-Clause Type 3 (unreal past) follows: If + Past Perfect (had + V.3), Subject + would have + V.3." },
        { q: "The candidates look forward to ___ their academy uniforms.", options: ["wear", "wearing", "wore", "worn"], answer: 1, explanation: "In 'look forward to', 'to' is a preposition, so it must be followed by a gerund (V-ing): 'wearing'." },
        { q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.", options: ["is", "was", "were", "has been"], answer: 2, explanation: "With 'Neither...nor', the verb agrees with the nearer subject ('the trainees' — plural) and 'yesterday' requires past tense ('were')." },
        { q: "The officer gave a very 'concise' briefing before the operation. What is the closest meaning of 'concise'?", options: ["brief and clear", "lengthy and detailed", "confusing", "delayed"], answer: 0, explanation: "'Concise' means expressing much in few words — brief, clear, and to the point." },
        { q: "A: 'Would you mind turning down the radio?' — B: '___'", options: ["Yes, please do.", "Not at all. I'll lower it right now.", "Never mind, it's broken.", "You're welcome."], answer: 1, explanation: "Replying 'Not at all' to 'Would you mind...?' means 'I don't mind at all — I am happy to do it.'" }
      ]
    },
    th: {
      title: "บทที่ 3: ไวยากรณ์และการใช้ภาษาอังกฤษ",
      subtitle: "ภาษาอังกฤษ • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: If-Clause, Tenses, Subject-Verb Agreement และบทสนทนา",
      summaryText: "ข้อสอบภาษาอังกฤษเตรียมทหารออกเรื่อง If-Clause, การเรียง Tense, Passive Voice, ความสอดคล้องของประธาน-กริยา, Gerund, คำศัพท์ และบทสนทนาที่สุภาพเป็นประจำทุกปี",
      questions: [
        { q: "If I ___ the commanding officer, I would improve the training schedule immediately.", options: ["am", "was", "were", "have been"], answer: 2, explanation: "ประโยคเงื่อนไขแบบที่ 2 (If-Clause Type 2 สมมติขัดกับความจริงในปัจจุบัน) ใช้ 'were' กับประธานทุกตัว: If + S + were, S + would + V.inf" },
        { q: "Each of the cadets ___ required to complete the 1,000-meter run before Friday.", options: ["are", "is", "were", "have"], answer: 1, explanation: "โครงสร้าง 'Each of + นามพหูพจน์' ถือว่าประธานหลักคือ 'Each' จึงต้องใช้กริยาเอกพจน์คือ 'is'" },
        { q: "By the time the rescue unit arrived, the civilians ___ to higher ground.", options: ["move", "have moved", "had moved", "will move"], answer: 2, explanation: "เหตุการณ์ที่เกิดขึ้นและเสร็จสิ้นก่อนอีกเหตุการณ์หนึ่งในอดีต ('arrived') ต้องใช้ Past Perfect (had + V.3) จึงตอบ 'had moved'" },
        { q: "The official exam results ___ announced on the website tomorrow morning.", options: ["will", "will be", "are being", "have been"], answer: 1, explanation: "ผลสอบถูกประกาศในอนาคต (tomorrow morning) จึงต้องใช้ Future Passive Voice คือ 'will be + V.3'" },
        { q: "She is responsible ___ coordinating the morning physical drill.", options: ["at", "with", "for", "on"], answer: 2, explanation: "สำนวนคำบุพบทที่ถูกต้องคือ 'responsible for + คำนาม / V-ing' แปลว่ารับผิดชอบต่อ..." },
        { q: "If the patrol had arrived five minutes earlier, they ___ the suspect.", options: ["caught", "will catch", "would catch", "would have caught"], answer: 3, explanation: "If-Clause Type 3 (สมมติตรงข้ามกับอดีต) ใช้โครงสร้าง If + had + V.3, S + would have + V.3" },
        { q: "The candidates look forward to ___ their academy uniforms.", options: ["wear", "wearing", "wore", "worn"], answer: 1, explanation: "สำนวน 'look forward to' คำว่า to เป็นคำบุพบท จึงต้องตามด้วย V-ing (Gerund) คือ 'wearing'" },
        { q: "Neither the squad leader nor the trainees ___ late for inspection yesterday.", options: ["is", "was", "were", "has been"], answer: 2, explanation: "โครงสร้าง 'Neither...nor' กริยาผันตามประธานตัวหลัง ('the trainees' พหูพจน์) และมีคำว่า yesterday จึงใช้อดีตพหูพจน์ 'were'" },
        { q: "The officer gave a very 'concise' briefing before the operation. คำว่า 'concise' มีความหมายใกล้เคียงข้อใดที่สุด?", options: ["brief and clear (กระชับและชัดเจน)", "lengthy and detailed (ยืดยาว)", "confusing (สับสน)", "delayed (ล่าช้า)"], answer: 0, explanation: "'concise' แปลว่า กระชับ ได้ใจความ ชัดเจน ซึ่งตรงกับ 'brief and clear'" },
        { q: "A: 'Would you mind turning down the radio?' — B: '___'", options: ["Yes, please do.", "Not at all. I'll lower it right now.", "Never mind, it's broken.", "You're welcome."], answer: 1, explanation: "คำถาม 'Would you mind...?' แปลว่า 'คุณจะรังเกียจไหมถ้า...' หากยินดีทำให้ ต้องตอบปฏิเสธความรังเกียจว่า 'Not at all' (ไม่รังเกียจเลย)" }
      ]
    }
  },
  {
    id: "lesson-4",
    en: {
      title: "Lesson 4: Thai Language & IT Essentials",
      subtitle: "Thai & IT • 10 Questions",
      summaryTitle: "Core Concept: Formal Thai Usage, Computing & Cybersecurity",
      summaryText: "Master high-frequency IT exam topics (network protocols, cybersecurity threats, hardware memory, Excel formulas, PDPA) alongside formal Thai idioms and polite vocabulary.",
      questions: [
        { q: "Which protocol secures web traffic between a browser and server using TLS/SSL encryption?", options: ["HTTP", "FTP", "HTTPS", "Telnet"], answer: 2, explanation: "HTTPS (Hypertext Transfer Protocol Secure) encrypts HTTP traffic over TLS/SSL to protect data in transit." },
        { q: "Which type of cyberattack tricks users into revealing passwords through fraudulent emails or fake login pages?", options: ["DDoS", "Phishing", "Defragmentation", "Overclocking"], answer: 1, explanation: "Phishing uses social engineering via deceptive emails, SMS, or lookalike websites to steal credentials or sensitive data." },
        { q: "In Microsoft Excel, which function calculates the arithmetic mean of cells A1 through A10?", options: ["=SUM(A1:A10)", "=COUNT(A1:A10)", "=AVERAGE(A1:A10)", "=MEDIAN(A1:A10)"], answer: 2, explanation: "=AVERAGE(A1:A10) returns the arithmetic mean of all numeric values in the specified range." },
        { q: "Why does enabling Two-Factor Authentication (2FA) significantly improve account security?", options: ["It makes passwords shorter", "It requires a second verification factor in addition to the password", "It disables HTTPS encryption", "It shares your password across devices"], answer: 1, explanation: "2FA protects accounts even if a password is leaked, because an attacker still lacks the second factor (such as an OTP code)." },
        { q: "What is the primary role of DNS (Domain Name System) on the Internet?", options: ["Translating domain names into IP addresses", "Scanning files for viruses", "Compressing PDF documents", "Cooling the computer CPU"], answer: 0, explanation: "DNS acts like the Internet's phonebook, translating human-readable domain names (e.g., astrebar.com) into numeric IP addresses." },
        { q: "Which type of computer memory is volatile and loses its data when power is turned off?", options: ["SSD", "ROM", "RAM", "USB Flash Drive"], answer: 2, explanation: "RAM (Random Access Memory) is volatile working memory; its contents are cleared once power is lost." },
        { q: "In Windows, which keyboard shortcut copies selected text or files to the clipboard?", options: ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"], answer: 0, explanation: "Ctrl + C copies, Ctrl + V pastes, Ctrl + X cuts, and Ctrl + Z undoes the previous action." },
        { q: "What does the Thai idiom 'น้ำขึ้นให้รีบตัก' (Make hay while the sun shines) advise?", options: ["Wait until the last minute to start", "Seize a good opportunity promptly when it arises", "Avoid taking any risks", "Save water during droughts only"], answer: 1, explanation: "'น้ำขึ้นให้รีบตัก' means taking prompt advantage of a favorable opportunity before it passes." },
        { q: "In formal Thai vocabulary (คำสุภาพ), what is the polite term for 'ปลาช่อน' (snakehead fish)?", options: ["ปลาใบไม้", "ปลายาว", "ปลาหาง", "ปลาสีขาว"], answer: 2, explanation: "In classical Thai polite usage tested frequently in civil service exams, 'ปลาหาง' is the polite term for 'ปลาช่อน' (while 'ปลาใบไม้' is for ปลาสลิด)." },
        { q: "Under Thailand's PDPA (Personal Data Protection Act), what is generally required before collecting a citizen's personal data?", options: ["Posting it on social media first", "Charging a processing fee", "No legal basis is needed", "Clear consent or a valid lawful basis"], answer: 3, explanation: "PDPA requires data controllers to obtain explicit consent or rely on a legally recognized lawful basis (such as legal obligation or public interest)." }
      ]
    },
    th: {
      title: "บทที่ 4: ภาษาไทยและเทคโนโลยีสารสนเทศ",
      subtitle: "ภาษาไทยและเทคโนโลยี • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: การใช้ภาษาไทย คำสุภาพ และพื้นฐานไอที-ความปลอดภัยไซเบอร์",
      summaryText: "รวมแนวข้อสอบที่ออกบ่อยทั้งด้านเทคโนโลยีสารสนเทศ (โปรโตคอลเครือข่าย ภัยไซเบอร์ หน่วยความจำ Excel และกฎหมาย PDPA) และภาษาไทย (สำนวนและคำสุภาพ)",
      questions: [
        { q: "โปรโตคอลใดที่ใช้เข้ารหัสการรับส่งข้อมูลบนเว็บไซต์ผ่าน TLS/SSL เพื่อความปลอดภัย?", options: ["HTTP", "FTP", "HTTPS", "Telnet"], answer: 2, explanation: "HTTPS (Hypertext Transfer Protocol Secure) เข้ารหัสข้อมูลระหว่างเบราว์เซอร์และเซิร์ฟเวอร์ด้วย TLS/SSL" },
        { q: "ภัยคุกคามไซเบอร์รูปแบบใดที่หลอกลวงผู้ใช้ผ่านอีเมลหรือเว็บไซต์ปลอมเพื่อให้กรอกรหัสผ่าน?", options: ["DDoS", "Phishing", "Defragmentation", "Overclocking"], answer: 1, explanation: "Phishing คือการหลอกลวงทางวิศวกรรมสังคมผ่านอีเมล ข้อความ หรือหน้าล็อกอินปลอม เพื่อขโมยข้อมูลสำคัญและรหัสผ่าน" },
        { q: "ในโปรแกรม Microsoft Excel ฟังก์ชันใดใช้หาค่าเฉลี่ยเลขคณิตของช่วงเซลล์ A1 ถึง A10?", options: ["=SUM(A1:A10)", "=COUNT(A1:A10)", "=AVERAGE(A1:A10)", "=MEDIAN(A1:A10)"], answer: 2, explanation: "=AVERAGE(A1:A10) ใช้คำนวณค่าเฉลี่ยเลขคณิตของตัวเลขทั้งหมดในช่วงเซลล์ที่กำหนด" },
        { q: "การเปิดใช้งานการยืนยันตัวตนสองชั้น (2FA) ช่วยเพิ่มความปลอดภัยให้บัญชีผู้ใช้ได้อย่างไร?", options: ["ช่วยให้ตั้งรหัสผ่านได้สั้นลง", "ต้องใช้หลักฐานยืนยันตัวตนชั้นที่สองเพิ่มเติมนอกเหนือจากรหัสผ่าน", "ช่วยปิดการเข้ารหัส HTTPS", "ช่วยแชร์รหัสผ่านให้อุปกรณ์อื่นอัตโนมัติ"], answer: 1, explanation: "2FA ช่วยป้องกันบัญชีแม้รหัสผ่านจะรั่วไหล เพราะผู้ไม่หวังดียังต้องผ่านการยืนยันตัวตนอีกชั้น เช่น รหัส OTP 6 หลัก" },
        { q: "ระบบ DNS (Domain Name System) ในเครือข่ายอินเทอร์เน็ตทำหน้าที่หลักอย่างไร?", options: ["แปลงชื่อโดเมนเว็บไซต์ให้เป็นหมายเลข IP Address", "สแกนไวรัสในไฟล์เอกสาร", "บีบอัดขนาดไฟล์ PDF", "ระบายความร้อนให้หน่วยประมวลผล (CPU)"], answer: 0, explanation: "DNS ทำหน้าที่คล้ายสมุดโทรศัพท์ของอินเทอร์เน็ต คอยแปลงชื่อโดเมนที่มนุษย์จำง่ายให้เป็นหมายเลข IP Address" },
        { q: "หน่วยความจำชนิดใดเป็นหน่วยความจำชั่วคราวที่ข้อมูลจะหายไปเมื่อปิดเครื่องคอมพิวเตอร์?", options: ["SSD", "ROM", "RAM", "แฟลชไดรฟ์ (USB Flash Drive)"], answer: 2, explanation: "RAM (Random Access Memory) เป็นหน่วยความจำชั่วคราว (Volatile Memory) ข้อมูลจะถูกล้างเมื่อไม่มีกระแสไฟฟ้าเลี้ยง" },
        { q: "ในระบบปฏิบัติการ Windows ปุ่มลัดใดใช้สำหรับ 'คัดลอก' (Copy) ข้อความหรือไฟล์ที่เลือกไว้?", options: ["Ctrl + C", "Ctrl + V", "Ctrl + X", "Ctrl + Z"], answer: 0, explanation: "Ctrl + C = คัดลอก (Copy), Ctrl + V = วาง (Paste), Ctrl + X = ตัด (Cut), Ctrl + Z = ย้อนกลับ (Undo)" },
        { q: "สำนวนไทย 'น้ำขึ้นให้รีบตัก' มีความหมายตรงกับข้อใดมากที่สุด?", options: ["รอจนนาทีสุดท้ายค่อยลงมือทำ", "เมื่อมีโอกาสดีเข้ามาควรรีบคว้าและลงมือทำทันที", "หลีกเลี่ยงการทำงานทุกชนิดที่มีความเสี่ยง", "ประหยัดน้ำเฉพาะในช่วงฤดูแล้ง"], answer: 1, explanation: "'น้ำขึ้นให้รีบตัก' หมายถึง เมื่อมีโอกาสดีหรือจังหวะเหมาะเข้ามา ควรรีบฉวยโอกาสทำให้เกิดประโยชน์ก่อนจะสายเกินไป" },
        { q: "คำสุภาพของคำว่า 'ปลาช่อน' ตามหลักภาษาไทยคือข้อใด?", options: ["ปลาใบไม้", "ปลายาว", "ปลาหาง", "ปลาสีขาว"], answer: 2, explanation: "คำสุภาพที่ออกสอบราชการบ่อย: ปลาช่อน = ปลาหาง, ปลาสลิด = ปลาใบไม้, ปลาร้า = ปลามัจฉะ" },
        { q: "ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) ก่อนเก็บรวบรวมหรือใช้ข้อมูลส่วนบุคคลของประชาชน โดยหลักทั่วไปต้องดำเนินการอย่างไร?", options: ["โพสต์ประกาศลงโซเชียลมีเดียก่อน", "เรียกเก็บค่าธรรมเนียมจากเจ้าของข้อมูล", "เก็บและเผยแพร่ได้ทันทีโดยไม่ต้องขออนุญาต", "ต้องได้รับความยินยอมอย่างชัดเจนหรือมีฐานทางกฎหมายรองรับ"], answer: 3, explanation: "กฎหมาย PDPA กำหนดให้ผู้ควบคุมข้อมูลส่วนบุคคลต้องขอความยินยอมจากเจ้าของข้อมูลอย่างชัดแจ้ง หรืออาศัยฐานทางกฎหมายที่กำหนดไว้" }
      ]
    }
  }
];
