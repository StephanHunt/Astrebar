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
        { q: "A patrol car travels 120 km in 1 hour 30 minutes. What is its average speed in km/h?", options: ["75 km/h", "80 km/h", "85 km/h", "90 km/h"], answer: 1, explanation: "1 hour 30 minutes = 1.5 hours. Average speed = 120 km ÷ 1.5 hours = 80 km/h." },
        { q: "A tactical vest originally costs 2,400 THB and is discounted by 15%. What is the sale price?", options: ["1,960 THB", "2,040 THB", "2,100 THB", "2,160 THB"], answer: 1, explanation: "15% of 2,400 = 360 THB. Sale price = 2,400 − 360 = 2,040 THB." },
        { q: "A squad has male to female officers in a ratio of 5 : 3. If there are 40 officers in total, how many are female?", options: ["12", "15", "18", "25"], answer: 1, explanation: "Total parts = 5 + 3 = 8. Female officers = (3 ÷ 8) × 40 = 15." },
        { q: "Find the next number in the sequence: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "The differences between consecutive terms increase by 2 each step: +3, +5, +7, +9, +11. So 27 + 11 = 38." },
        { q: "If 3x + 7 = 28, what is the value of 2x − 4?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21, so x = 7. Substituting into 2x − 4 gives 2(7) − 4 = 10." },
        { q: "Officer A can complete a report in 6 hours, and Officer B can complete it in 3 hours. Working together, how long will they take?", options: ["1.5 hours", "2 hours", "2.5 hours", "3 hours"], answer: 1, explanation: "Combined rate = 1/6 + 1/3 = 3/6 = 1/2 report per hour, so together they take 2 hours." },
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
        { q: "รถสายตรวจแล่นได้ระยะทาง 120 กิโลเมตร ในเวลา 1 ชั่วโมง 30 นาที ความเร็วเฉลี่ยของรถคันนี้คือกี่กิโลเมตรต่อชั่วโมง?", options: ["75 กม./ชม.", "80 กม./ชม.", "85 กม./ชม.", "90 กม./ชม."], answer: 1, explanation: "1 ชั่วโมง 30 นาที = 1.5 ชั่วโมง ดังนั้น ความเร็วเฉลี่ย = 120 กม. ÷ 1.5 ชม. = 80 กม./ชม." },
        { q: "เสื้อเกราะยุทธวิธีราคาปกติ 2,400 บาท ลดราคา 15% จะต้องจ่ายเงินกี่บาท?", options: ["1,960 บาท", "2,040 บาท", "2,100 บาท", "2,160 บาท"], answer: 1, explanation: "ส่วนลด 15% ของ 2,400 = 360 บาท ราคาหลังหักส่วนลด = 2,400 − 360 = 2,040 บาท" },
        { q: "หน่วยปฏิบัติการมีตำรวจชายต่อหญิงในอัตราส่วน 5 : 3 หากมีกำลังพลทั้งหมด 40 นาย จะมีตำรวจหญิงกี่นาย?", options: ["12 นาย", "15 นาย", "18 นาย", "25 นาย"], answer: 1, explanation: "อัตราส่วนรวม = 5 + 3 = 8 ส่วน จำนวนตำรวจหญิง = (3 ÷ 8) × 40 = 15 นาย" },
        { q: "จงหาตัวเลขถัดไปในอนุกรม: 3, 6, 11, 18, 27, ___", options: ["34", "36", "38", "40"], answer: 2, explanation: "ผลต่างระหว่างพจน์ติดกันเพิ่มขึ้นทีละ 2 คือ +3, +5, +7, +9, +11 ดังนั้น 27 + 11 = 38" },
        { q: "ถ้า 3x + 7 = 28 แล้วค่าของ 2x − 4 เท่ากับข้อใด?", options: ["10", "12", "14", "16"], answer: 0, explanation: "3x = 28 − 7 = 21 จะได้ x = 7 นำไปแทนค่าใน 2x − 4 = 2(7) − 4 = 10" },
        { q: "เจ้าหน้าที่ ก ทำรายงานเสร็จใน 6 ชั่วโมง เจ้าหน้าที่ ข ทำเสร็จใน 3 ชั่วโมง หากช่วยกันทำจะเสร็จในกี่ชั่วโมง?", options: ["1.5 ชั่วโมง", "2 ชั่วโมง", "2.5 ชั่วโมง", "3 ชั่วโมง"], answer: 1, explanation: "อัตรารวมต่อชั่วโมง = 1/6 + 1/3 = 3/6 = 1/2 งาน/ชม. ดังนั้นช่วยกันทำจะใช้เวลา 2 ชั่วโมง" },
        { q: "จำนวนผู้สมัครสอบเพิ่มขึ้นจาก 500 คน ในปีก่อน เป็น 625 คน ในปีนี้ คิดเป็นเพิ่มขึ้นกี่เปอร์เซ็นต์?", options: ["15%", "20%", "25%", "30%"], answer: 2, explanation: "ร้อยละที่เพิ่มขึ้น = [(625 − 500) ÷ 500] × 100 = (125 ÷ 500) × 100 = 25%" },
        { q: "คะแนนทดสอบสมรรถภาพ 5 ครั้ง คือ 72, 78, 84, 86 และ 80 คะแนนเฉลี่ยคือข้อใด?", options: ["78", "80", "82", "84"], answer: 1, explanation: "ผลรวม = 72 + 78 + 84 + 86 + 80 = 400 ค่าเฉลี่ย = 400 ÷ 5 = 80" },
        { q: "จากผู้เข้าสอบ 50 คน สอบผ่านว่ายน้ำ 30 คน สอบผ่านวิ่ง 28 คน และผ่านทั้งสองอย่าง 10 คน จะมีคนที่ไม่ผ่านทั้งสองอย่างกี่คน?", options: ["2 คน", "4 คน", "8 คน", "12 คน"], answer: 0, explanation: "ผู้ที่ผ่านอย่างน้อยหนึ่งอย่าง = 30 + 28 − 10 = 48 คน ดังนั้นไม่ผ่านทั้งสองอย่าง = 50 − 48 = 2 คน" }
      ]
    }
  },
  {
    id: "lesson-2",
    en: {
      title: "Lesson 2: Criminal Law & Police Act Essentials",
      subtitle: "Law & Police Act • 10 Questions",
      summaryTitle: "Core Concept: Criminal Liability, Defense & Procedure",
      summaryText: "Focus on core Thai Criminal Code rules (intent, negligence, attempt, self-defense, necessity, age thresholds) and Criminal Procedure rules (warrants, flagrant offenses, and suspect rights).",
      questions: [
        { q: "Which condition is required for an act to qualify as lawful self-defense?", options: ["The threat has already ended an hour ago", "The danger is unlawful and imminent", "Any level of force is allowed regardless of threat", "A written permit was obtained beforehand"], answer: 1, explanation: "Lawful self-defense requires an immediate (imminent) unlawful danger and a proportionate defensive response." },
        { q: "When can an officer conduct an arrest without a prior court warrant?", options: ["Whenever a neighbor makes an unverified rumor", "When the suspect is caught committing a flagrant offense", "Only on weekdays between 08:00 and 16:00", "Never under any circumstances"], answer: 1, explanation: "An arrest without a warrant is permitted when a person is caught in the act (flagrante delicto) or under urgent statutory exceptions." },
        { q: "Under the Thai Criminal Code (Section 73), a child of what age is exempt from criminal punishment?", options: ["Not over 10 years old", "Not over 12 years old", "Not over 15 years old", "Not over 18 years old"], answer: 1, explanation: "Under the amended Section 73 of the Thai Criminal Code, a child not over 12 years of age shall not be punished for committing an offense." },
        { q: "Under Section 59, committing an act without intent but failing to exercise the care a reasonable person would in the same situation is called what?", options: ["Premeditation", "Provocation", "Negligence", "Necessity"], answer: 2, explanation: "Section 59 defines negligence as acting without intent, yet without the care that a person of ordinary prudence would exercise under such circumstances." },
        { q: "Under Section 80 of the Thai Criminal Code, what punishment generally applies to an attempted offense?", options: ["One-half (1/2) of the prescribed penalty", "Two-thirds (2/3) of the prescribed penalty", "Full penalty without reduction", "Warning only"], answer: 1, explanation: "Section 80 stipulates that whoever attempts to commit an offense shall generally be liable to two-thirds (2/3) of the punishment prescribed by law." },
        { q: "As a general rule under the Criminal Procedure Code, what is required before searching a private residence?", options: ["A search warrant issued by a court", "Only a verbal notice to a neighbor", "An email sent to the district office", "No authorization is ever needed"], answer: 0, explanation: "Searching a private place generally requires a judicial search warrant unless strict statutory exceptions (such as hot pursuit or flagrant offense inside) apply." },
        { q: "Under Section 18 of the Thai Criminal Code, which of the following is the most severe statutory criminal punishment?", options: ["Forfeiture of property", "Fine", "Confinement", "Death penalty"], answer: 3, explanation: "Section 18 lists the five criminal punishments in order of severity: death, imprisonment, confinement, fine, and forfeiture of property." },
        { q: "Under Section 86, a Supporter who aids or facilitates an offense before or during its commission faces what fraction of the prescribed punishment?", options: ["One-third (1/3)", "One-half (1/2)", "Two-thirds (2/3)", "Double the penalty"], answer: 2, explanation: "Under Section 86 of the Thai Criminal Code, a supporter (ผู้สนับสนุน) is liable to two-thirds (2/3) of the punishment prescribed for the offense." },
        { q: "Under Section 83 of the Criminal Procedure Code, what must an arresting officer inform the suspect immediately upon arrest?", options: ["Only the location of the nearest hospital", "The charge and the right to remain silent or contact a lawyer/trusted person", "The officer's home address", "Nothing until arriving at court"], answer: 1, explanation: "Officers must inform the arrested person of the charge, show the warrant if any, and notify them of their right to remain silent and to contact a lawyer or trusted person." },
        { q: "Acting under unavoidable compulsion to save oneself or another from imminent danger not caused by one's own fault is known as what?", options: ["Act of necessity (Section 67)", "Self-defense (Section 68)", "Attempted offense (Section 80)", "Instigation (Section 84)"], answer: 0, explanation: "Section 67 governs acts of necessity (กระทำด้วยความจำเป็น), which excuse punishment when escaping unavoidable imminent danger not created by one's own fault." }
      ]
    },
    th: {
      title: "บทที่ 2: หลักกฎหมายอาญาและ พ.ร.บ. ตำรวจ",
      subtitle: "กฎหมายและ พ.ร.บ. ตำรวจ • 10 ข้อ",
      summaryTitle: "หลักสำคัญ: ความรับผิดทางอาญา การป้องกัน และวิธีพิจารณาความอาญา",
      summaryText: "ทบทวนหลักกฎหมายอาญาที่ออกสอบประจำ เช่น เจตนา ประมาท พยายามกระทำความผิด การป้องกันโดยชอบด้วยกฎหมาย ความจำเป็น เกณฑ์อายุ และหลักการจับ-ค้นตาม ป.วิ.อาญา",
      questions: [
        { q: "ข้อใดคือเงื่อนไขสำคัญของการกระทำที่ถือเป็นการป้องกันโดยชอบด้วยกฎหมาย?", options: ["ภยันตรายนั้นได้ผ่านพ้นไปแล้วหนึ่งชั่วโมง", "มีภยันตรายอันละเมิดต่อกฎหมายและใกล้จะถึง", "สามารถใช้กำลังระดับใดก็ได้โดยไม่ต้องคำนึงถึงเหตุ", "ต้องได้รับใบอนุญาตเป็นลายลักษณ์อักษรล่วงหน้า"], answer: 1, explanation: "การป้องกันโดยชอบด้วยกฎหมาย (มาตรา 68) ต้องมีภยันตรายอันละเมิดต่อกฎหมายที่ใกล้จะถึง และต้องกระทำพอสมควรแก่เหตุ" },
        { q: "เจ้าพนักงานตำรวจสามารถจับกุมผู้ต้องสงสัยโดยไม่มีหมายจับของศาลได้ในกรณีใด?", options: ["เมื่อเพื่อนบ้านเล่าลือโดยไม่มีหลักฐานยืนยัน", "เมื่อพบการกระทำความผิดซึ่งหน้า", "เฉพาะวันทำการระหว่างเวลา 08:00 ถึง 16:00 น.", "ไม่สามารถทำได้ในทุกกรณี"], answer: 1, explanation: "การจับกุมโดยไม่มีหมายจับทำได้เมื่อบุคคลนั้นกระทำความผิดซึ่งหน้า หรือมีเหตุจำเป็นเร่งด่วนตามที่ประมวลกฎหมายวิธีพิจารณาความอาญากำหนด" },
        { q: "ตามประมวลกฎหมายอาญาฉบับแก้ไขเพิ่มเติม (มาตรา 73) เด็กอายุไม่เกินกี่ปีกระทำความผิดไม่ต้องรับโทษ?", options: ["ไม่เกิน 10 ปี", "ไม่เกิน 12 ปี", "ไม่เกิน 15 ปี", "ไม่เกิน 18 ปี"], answer: 1, explanation: "ตามประมวลกฎหมายอาญา มาตรา 73 (แก้ไข พ.ศ. 2565) เด็กอายุยังไม่เกิน 12 ปี กระทำการอันกฎหมายบัญญัติเป็นความผิด เด็กนั้นไม่ต้องรับโทษ" },
        { q: "ตามมาตรา 59 การกระทำโดยมิใช่เจตนา แต่ปราศจากความระมัดระวังซึ่งบุคคลในภาวะเช่นนั้นจักต้องมีตามวิสัยและพฤติการณ์ เรียกว่าอะไร?", options: ["การไตร่ตรองไว้ก่อน", "การบันดาลโทสะ", "การกระทำโดยประมาท", "การกระทำด้วยความจำเป็น"], answer: 2, explanation: "มาตรา 59 วรรคสี่ นิยาม 'การกระทำโดยประมาท' ว่าเป็นการกระทำความผิดมิใช่โดยเจตนา แต่กระทำโดยปราศจากความระมัดระวังตามวิสัยและพฤติการณ์" },
        { q: "ตามมาตรา 80 ผู้พยายามกระทำความผิด โดยหลักทั่วไปต้องระวางโทษตามข้อใด?", options: ["กึ่งหนึ่ง (1/2) ของโทษที่กฎหมายกำหนด", "สองในสามส่วน (2/3) ของโทษที่กฎหมายกำหนด", "รับโทษเต็มอัตราโดยไม่ลดโทษ", "ว่ากล่าวตักเตือนเท่านั้น"], answer: 1, explanation: "มาตรา 80 บัญญัติว่าผู้ใดพยายามกระทำความผิด ผู้นั้นต้องระวางโทษสองในสามส่วนของโทษที่กฎหมายกำหนดไว้สำหรับความผิดนั้น" },
        { q: "โดยหลักทั่วไปตามประมวลกฎหมายวิธีพิจารณาความอาญา การเข้าค้นในที่รโหฐานจะต้องมีสิ่งใด?", options: ["หมายค้นที่ออกโดยศาล", "คำบอกเล่าจากเพื่อนบ้านเท่านั้น", "จดหมายแจ้งไปยังที่ว่าการอำเภอ", "ไม่จำเป็นต้องขออนุญาตใดๆ"], answer: 0, explanation: "การค้นในที่รโหฐานโดยหลักต้องมีคำสั่งหรือหมายค้นของศาล เว้นแต่เข้าข้อยกเว้นเร่งด่วนที่กฎหมายบัญญัติไว้ชัดเจน" },
        { q: "ตามมาตรา 18 แห่งประมวลกฎหมายอาญา โทษทางอาญาที่หนักที่สุดคือข้อใด?", options: ["ริบทรัพย์สิน", "ปรับ", "กักขัง", "ประหารชีวิต"], answer: 3, explanation: "มาตรา 18 กำหนดโทษสำหรับลงแก่ผู้กระทำความผิด 5 สถาน เรียงจากหนักไปเบา คือ ประหารชีวิต จำคุก กักขัง ปรับ และริบทรัพย์สิน" },
        { q: "ตามมาตรา 86 ผู้สนับสนุนการกระทำความผิดต้องระวางโทษกี่ส่วนของโทษที่กำหนดไว้สำหรับความผิดนั้น?", options: ["หนึ่งในสามส่วน (1/3)", "กึ่งหนึ่ง (1/2)", "สองในสามส่วน (2/3)", "สองเท่าของโทษปกติ"], answer: 2, explanation: "มาตรา 86 กำหนดให้ผู้สนับสนุนต้องระวางโทษสองในสามส่วนของโทษที่กำหนดไว้สำหรับความผิดที่สนับสนุนนั้น" },
        { q: "ตาม ป.วิ.อาญา มาตรา 83 เมื่อเจ้าพนักงานทำการจับกุมผู้ต้องหา ต้องแจ้งสิ่งใดให้ผู้ถูกจับทราบทันที?", options: ["แจ้งเฉพาะที่ตั้งโรงพยาบาลใกล้เคียง", "แจ้งข้อกล่าวหา สิทธิที่จะไม่ให้การ และสิทธิในการพบทนายความหรือผู้ไว้วางใจ", "แจ้งที่อยู่ส่วนตัวของเจ้าพนักงาน", "ไม่ต้องแจ้งใดๆ จนกว่าจะถึงศาล"], answer: 1, explanation: "มาตรา 83 กำหนดให้แจ้งข้อกล่าวหา แสดงหมายจับ (ถ้ามี) และแจ้งสิทธิที่จะไม่ให้การ รวมถึงสิทธิพบและปรึกษาทนายความหรือแจ้งญาติ" },
        { q: "การกระทำเพื่อให้พ้นจากภยันตรายที่ใกล้จะถึงและไม่สามารถหลีกเลี่ยงให้พ้นโดยวิธีอื่นใดได้ โดยภยันตรายนั้นตนมิได้ก่อให้เกิดขึ้นเพราะความผิดของตน เรียกว่าอะไร?", options: ["การกระทำด้วยความจำเป็น (มาตรา 67)", "การป้องกันโดยชอบ (มาตรา 68)", "การพยายามกระทำความผิด (มาตรา 80)", "การใช้ให้กระทำความผิด (มาตรา 84)"], answer: 0, explanation: "มาตรา 67 บัญญัติเรื่อง 'การกระทำด้วยความจำเป็น' ซึ่งผู้กระทำไม่ต้องรับโทษหากทำพอสมควรแก่เหตุเพื่อพ้นภยันตรายที่หลีกเลี่ยงไม่ได้" }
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
      summaryText: "ข้อสอบภาษาอังกฤษสายตำรวจและเตรียมทหารออกเรื่อง If-Clause, การเรียง Tense, Passive Voice, ความสอดคล้องของประธาน-กริยา, Gerund, คำศัพท์ และบทสนทนาที่สุภาพเป็นประจำทุกปี",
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
