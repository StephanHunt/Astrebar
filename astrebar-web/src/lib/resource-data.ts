export type ServiceBranch = 'police' | 'army' | 'navy' | 'airforce';

export interface BranchResourceLocale {
  examTitle: string;
  examNote: string;
  checklistTitle: string;
  checklistDesc: string;
  fitnessHint: string;
  checklist: Array<{ key: string; html: string }>;
  formulas: Array<{ tag: string; val: string }>;
  standards: Array<{ tag: string; val: string }>;
}

export interface BranchResourceConfig {
  defaultDate: string;
  en: BranchResourceLocale;
  th: BranchResourceLocale;
}

export const BRANCH_RESOURCE_DATA: Record<ServiceBranch, BranchResourceConfig> = {
  police: {
    defaultDate: "2027-02-28",
    en: {
      examTitle: "Royal Thai Police NCO Written Exam",
      examNote: "Typical recruitment window: Jan–Mar. Customize your official test date on the right.",
      checklistTitle: "Police NCO Core Study Checklist",
      checklistDesc: "Track your mastery across all 6 core Royal Thai Police NCO examination subjects.",
      fitnessHint: "Royal Thai Police Stage 2 physical test benchmarks (1,000m Run, 50m Sprint, 25m Swim, Broad Jump).",
      checklist: [
        { key: "p1", html: "<strong>General Ability:</strong> Number series, percentages, ratios, equations & logical reasoning" },
        { key: "p2", html: "<strong>Criminal & Procedural Law:</strong> Arrest warrants, self-defense, jurisdiction & Police Act" },
        { key: "p3", html: "<strong>Thai Language:</strong> Reading comprehension, formal idioms & sentence structure" },
        { key: "p4", html: "<strong>English:</strong> Tenses, If-clauses, vocabulary, error ID & conversation" },
        { key: "p5", html: "<strong>IT & Computer Basics:</strong> Cybersecurity, networking, Office tools & digital literacy" },
        { key: "p6", html: "<strong>Social Ethics & Civic Duties:</strong> Constitution, ASEAN, ethics & current national affairs" }
      ],
      formulas: [
        { tag: "Speed, Distance & Time", val: "Distance = Speed × Time &nbsp;|&nbsp; Avg Speed = Total Distance ÷ Total Time" },
        { tag: "Percentage Change", val: "% Change = [(New − Old) ÷ Old] × 100" },
        { tag: "If-Clause Type 2", val: "If + Past Simple (V.2 / were), Subject + would + V.inf" },
        { tag: "Warrantless Arrest", val: "Permitted in flagrante delicto (caught in the act) or urgent statutory pursuit." }
      ],
      standards: [
        { tag: "1,000m Run Benchmark", val: "Target under 4:15 mins (Male) / 5:15 mins (Female) for full score." },
        { tag: "50m Sprint & 25m Swim", val: "Sprint under 7.2s (Male) / 8.5s (Female); swim 25m continuously without touching floor." },
        { tag: "Required Application Folder", val: "National ID, house registration, transcript, medical certificate & criminal background check." }
      ]
    },
    th: {
      examTitle: "สอบข้อเขียนนักเรียนนายสิบตำรวจ (นสต.)",
      examNote: "ช่วงรับสมัคร/สอบโดยประมาณ: ม.ค.–มี.ค. สามารถปรับวันสอบเป้าหมายของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบนายสิบตำรวจ 6 วิชาหลัก",
      checklistDesc: "ติดตามความคืบหน้าการอ่านครบทุกหมวดวิชาของสนามสอบนายสิบตำรวจ",
      fitnessHint: "คำนวณคะแนนทดสอบสมรรถภาพร่างกายรอบ 2 นายสิบตำรวจ (วิ่ง 1,000 ม., วิ่ง 50 ม., ว่ายน้ำ, ยืนกระโดดไกล)",
      checklist: [
        { key: "p1", html: "<strong>ความสามารถทั่วไป:</strong> อนุกรม ร้อยละ อัตราส่วน สมการ และเงื่อนไขสัญลักษณ์" },
        { key: "p2", html: "<strong>กฎหมายอาญาและ ป.วิ.อาญา:</strong> การจับกุม-ค้น การป้องกันโดยชอบ และ พ.ร.บ.ตำรวจ" },
        { key: "p3", html: "<strong>ภาษาไทย:</strong> การอ่านจับใจความ สำนวน คำราชาศัพท์ และการเรียงประโยค" },
        { key: "p4", html: "<strong>ภาษาอังกฤษ:</strong> Tenses, If-Clause, คำศัพท์ และบทสนทนา" },
        { key: "p5", html: "<strong>เทคโนโลยีสารสนเทศ:</strong> ความปลอดภัยไซเบอร์ เครือข่าย และโปรแกรมสำนักงาน" },
        { key: "p6", html: "<strong>สังคม วัฒนธรรม และจริยธรรม:</strong> รัฐธรรมนูญ หน้าที่พลเมือง และเหตุการณ์ปัจจุบัน" }
      ],
      formulas: [
        { tag: "ระยะทาง อัตราเร็ว และเวลา", val: "ระยะทาง = อัตราเร็ว × เวลา &nbsp;|&nbsp; ความเร็วเฉลี่ย = ระยะทางรวม ÷ เวลารวม" },
        { tag: "ร้อยละการเปลี่ยนแปลง", val: "% การเปลี่ยนแปลง = [(ค่าใหม่ − ค่าเดิม) ÷ ค่าเดิม] × 100" },
        { tag: "If-Clause แบบที่ 2", val: "If + Past Simple (V.2 / were), Subject + would + V.inf" },
        { tag: "การจับกุมโดยไม่มีหมายจับ", val: "ทำได้เมื่อพบการกระทำความผิดซึ่งหน้า หรือมีเหตุจำเป็นเร่งด่วนตามกฎหมาย" }
      ],
      standards: [
        { tag: "เกณฑ์วิ่ง 1,000 เมตร", val: "ตั้งเป้าต่ำกว่า 4:15 นาที (ชาย) / 5:15 นาที (หญิง) เพื่อเก็บคะแนนเต็ม" },
        { tag: "วิ่ง 50 ม. และว่ายน้ำ 25 ม.", val: "วิ่ง 50 ม. ต่ำกว่า 7.2 วินาที (ชาย) / 8.5 วินาที (หญิง) และว่ายน้ำต่อเนื่องไม่แตะพื้น" },
        { tag: "แฟ้มเอกสารสมัครสอบ", val: "บัตรประชาชน ทะเบียนบ้าน วุฒิการศึกษา ใบรับรองแพทย์ และตรวจสอบประวัติอาชญากรรม" }
      ]
    }
  },
  army: {
    defaultDate: "2027-03-21",
    en: {
      examTitle: "CRMA Armed Forces Prep Cadet Exam (Army)",
      examNote: "Typical written exam window: March. Customize your exact exam date on the right.",
      checklistTitle: "CRMA Cadet Core Study Checklist",
      checklistDesc: "Track coverage across the 6 high-weight subjects for Chulachomklao Royal Military Academy.",
      fitnessHint: "Armed Forces Prep Cadet Stage 2 physical score estimator (1,000m Run, Pull-ups, Sit-ups, Push-ups, 50m Swim).",
      checklist: [
        { key: "a1", html: "<strong>Mathematics (High Weight):</strong> Sets, logic, functions, trigonometry, vectors & probability" },
        { key: "a2", html: "<strong>Physics:</strong> Kinematics, Newton's laws, work-energy, electricity & waves" },
        { key: "a3", html: "<strong>Chemistry & Biology:</strong> Stoichiometry, acid-base, atomic structure & basic ecology" },
        { key: "a4", html: "<strong>English:</strong> Reading passages, cloze tests, grammar & military/academic vocab" },
        { key: "a5", html: "<strong>Thai Language:</strong> Literature analysis, royal vocabulary & formal composition" },
        { key: "a6", html: "<strong>Social Studies & History:</strong> Thai military history, geography & civic law" }
      ],
      formulas: [
        { tag: "Uniform Acceleration (Physics)", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "Work & Kinetic Energy", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "Quadratic Formula", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "Ohm's Law & Power", val: "V = IR &nbsp;|&nbsp; P = IV = I²R = V²/R" }
      ],
      standards: [
        { tag: "8-Station Cadet Physical Test", val: "Includes 1,000m run, pull-ups, sit-ups, push-ups, 50m swim, shuttle run, sit-and-reach & standing jump." },
        { tag: "Swimming Requirement", val: "50m freestyle/breaststroke — under 45s yields top tier points; no resting on pool floor." },
        { tag: "Stage 2 Medical & Vision", val: "Strict color-vision, dental, posture, and orthopedic screening required before interview." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารบก (จปร.)",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: มีนาคม สามารถกำหนดวันสอบเป้าหมายจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทบ. (จปร.)",
      checklistDesc: "ติดตามความคืบหน้าการอ่านครบ 6 กลุ่มวิชาหลักของสนามสอบนายร้อย จปร.",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เตรียมทหาร (วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม.)",
      checklist: [
        { key: "a1", html: "<strong>คณิตศาสตร์ (น้ำหนักสูง):</strong> เซต ตรรกศาสตร์ ฟังก์ชัน ตรีโกณมิติ เวกเตอร์ และความน่าจะเป็น" },
        { key: "a2", html: "<strong>ฟิสิกส์:</strong> การเคลื่อนที่ กฎนิวตัน งาน-พลังงาน ไฟฟ้า และคลื่น" },
        { key: "a3", html: "<strong>เคมีและชีววิทยา:</strong> ปริมาณสารสัมพันธ์ กรด-เบส โครงสร้างอะตอม และระบบนิเวศ" },
        { key: "a4", html: "<strong>ภาษาอังกฤษ:</strong> Reading, Cloze Test, ไวยากรณ์ และคำศัพท์เชิงวิชาการ" },
        { key: "a5", html: "<strong>ภาษาไทย:</strong> หลักภาษา วรรณคดี คำราชาศัพท์ และการตีความบทความ" },
        { key: "a6", html: "<strong>สังคมศึกษาและประวัติศาสตร์:</strong> ประวัติศาสตร์ชาติไทย ภูมิศาสตร์ และหน้าที่พลเมือง" }
      ],
      formulas: [
        { tag: "การเคลื่อนที่ความเร่งคงที่", val: "v = u + at &nbsp;|&nbsp; s = ut + ½at² &nbsp;|&nbsp; v² = u² + 2as" },
        { tag: "งานและพลังงาน", val: "W = F·s·cosθ &nbsp;|&nbsp; Ek = ½mv² &nbsp;|&nbsp; Ep = mgh" },
        { tag: "สูตรสมการกำลังสอง", val: "x = [−b ± √(b² − 4ac)] ÷ 2a" },
        { tag: "กฎของโอห์มและกำลังไฟฟ้า", val: "V = IR &nbsp;|&nbsp; P = IV = I²R = V²/R" }
      ],
      standards: [
        { tag: "ทดสอบพลศึกษา 8 สถานี", val: "วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม., วิ่งเก็บของ, นั่งงอตัว และยืนกระโดดไกล" },
        { tag: "เกณฑ์ว่ายน้ำ 50 เมตร", val: "ว่ายน้ำ 50 ม. ต่อเนื่อง ทำเวลาต่ำกว่า 45 วินาทีเพื่อเก็บคะแนนระดับสูง" },
        { tag: "ตรวจร่างกายและสายตารอบ 2", val: "ตรวจตาบอดสี ฟัน โครงสร้างร่างกาย และเอกซเรย์ปอดก่อนเข้าสอบสัมภาษณ์" }
      ]
    }
  },
  navy: {
    defaultDate: "2027-03-28",
    en: {
      examTitle: "Royal Thai Naval Academy Prep Cadet Exam",
      examNote: "Typical written exam window: Late March. Customize your target exam date on the right.",
      checklistTitle: "Naval Cadet Core Study Checklist",
      checklistDesc: "Track your preparation across Math, Science, English, and Naval Stage 2 water readiness.",
      fitnessHint: "Naval Cadet Stage 2 physical score estimator — swimming speed carries critical weight.",
      checklist: [
        { key: "n1", html: "<strong>Mathematics:</strong> Algebra, geometry, trigonometry, matrices & analytic geometry" },
        { key: "n2", html: "<strong>Physics (Fluids & Mechanics):</strong> Buoyancy, pressure, forces, optics & electromagnetism" },
        { key: "n3", html: "<strong>Chemistry:</strong> Periodic trends, solutions, gas laws & chemical reactions" },
        { key: "n4", html: "<strong>English:</strong> Maritime/general reading comprehension, grammar & vocabulary" },
        { key: "n5", html: "<strong>Thai & Social Studies:</strong> Thai maritime history, geography & reading analysis" },
        { key: "n6", html: "<strong>50m Swim Endurance:</strong> Practice smooth breathing & flip-turn / wall push efficiency" }
      ],
      formulas: [
        { tag: "Hydrostatic Pressure & Buoyancy", val: "P = ρgh &nbsp;|&nbsp; Fb = ρVg (Archimedes' Principle)" },
        { tag: "Ideal Gas Law", val: "PV = nRT &nbsp;|&nbsp; P₁V₁/T₁ = P₂V₂/T₂" },
        { tag: "Trigonometric Identities", val: "sin²θ + cos²θ = 1 &nbsp;|&nbsp; sin(2θ) = 2sinθcosθ" },
        { tag: "Wave Speed", val: "v = fλ &nbsp;|&nbsp; T = 1/f" }
      ],
      standards: [
        { tag: "Swimming Priority (Navy)", val: "50m swim is mandatory — disqualification if unable to complete without touching bottom/ropes." },
        { tag: "1,000m Run & Upper Body", val: "Aim under 3:45 mins (1,000m) and 12+ strict pull-ups for competitive Naval ranking." },
        { tag: "Stage 2 Documents", val: "Transcript, parent consent, medical records & Naval Academy application slip." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารเรือ",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: ปลายเดือนมีนาคม สามารถปรับวันสอบจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทร. (นายเรือ)",
      checklistDesc: "ติดตามความคืบหน้าวิชาคณิตศาสตร์ วิทยาศาสตร์ ภาษาอังกฤษ และความพร้อมว่ายน้ำ",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เหล่าทหารเรือ (เน้นความเร็วว่ายน้ำ 50 ม. และวิ่ง 1,000 ม.)",
      checklist: [
        { key: "n1", html: "<strong>คณิตศาสตร์:</strong> พีชคณิต เรขาคณิต ตรีโกณมิติ เมทริกซ์ และเรขาคณิตวิเคราะห์" },
        { key: "n2", html: "<strong>ฟิสิกส์ (เน้นกลศาสตร์และของไหล):</strong> แรงลอยตัว ความดัน แสง และแม่เหล็กไฟฟ้า" },
        { key: "n3", html: "<strong>เคมี:</strong> ตารางธาตุ สารละลาย กฎของแก๊ส และปฏิกิริยาเคมี" },
        { key: "n4", html: "<strong>ภาษาอังกฤษ:</strong> การอ่านบทความ ไวยากรณ์ และคำศัพท์วิชาการ" },
        { key: "n5", html: "<strong>ภาษาไทยและสังคมศึกษา:</strong> ประวัติศาสตร์ทางทะเล ภูมิศาสตร์ และการจับใจความ" },
        { key: "n6", html: "<strong>ทักษะว่ายน้ำ 50 เมตร:</strong> ฝึกจังหวะหายใจและออกตัวเพื่อทำเวลาให้ดีที่สุด" }
      ],
      formulas: [
        { tag: "ความดันของไหลและแรงพยุง", val: "P = ρgh &nbsp;|&nbsp; Fb = ρVg (หลักอาร์คิมีดีส)" },
        { tag: "กฎของแก๊สอุดมคติ", val: "PV = nRT &nbsp;|&nbsp; P₁V₁/T₁ = P₂V₂/T₂" },
        { tag: "เอกลักษณ์ตรีโกณมิติ", val: "sin²θ + cos²θ = 1 &nbsp;|&nbsp; sin(2θ) = 2sinθcosθ" },
        { tag: "อัตราเร็วคลื่น", val: "v = fλ &nbsp;|&nbsp; T = 1/f" }
      ],
      standards: [
        { tag: "เกณฑ์ว่ายน้ำ (เหล่า ทร. สำคัญมาก)", val: "ต้องว่ายน้ำ 50 ม. ให้ผ่านโดยไม่แตะพื้นหรือจับลู่ หากไม่ผ่านถือว่าตกทันที" },
        { tag: "วิ่ง 1,000 ม. และดึงข้อ", val: "ตั้งเป้าวิ่งต่ำกว่า 3:45 นาที และดึงข้อ 12 ครั้งขึ้นไปเพื่อเก็บคะแนนแข่งขัน" },
        { tag: "เอกสารสอบรอบ 2", val: "ปพ.1 หนังสือยินยอมผู้ปกครอง ใบสมัครสอบ และหลักฐานตรวจร่างกาย" }
      ]
    }
  },
  airforce: {
    defaultDate: "2027-04-04",
    en: {
      examTitle: "Royal Thai Air Force Academy Prep Cadet Exam",
      examNote: "Typical written exam window: Late March – Early April. Customize your date on the right.",
      checklistTitle: "Air Force Cadet Core Study Checklist",
      checklistDesc: "Track high-yield STEM, English, and aviation-grade medical & physical readiness.",
      fitnessHint: "Air Force Cadet Stage 2 physical score estimator (1,000m Run, Pull-ups, Sit-ups, Push-ups, 50m Swim).",
      checklist: [
        { key: "af1", html: "<strong>Mathematics:</strong> Functions, exponential/log, vectors, calculus basics & statistics" },
        { key: "af2", html: "<strong>Physics (Aerodynamics & Electricity):</strong> Projectile motion, circular motion, circuits & fluids" },
        { key: "af3", html: "<strong>Chemistry & General Science:</strong> Gases, thermochemistry, atomic models & earth science" },
        { key: "af4", html: "<strong>English (High Priority):</strong> Aviation/technical reading, grammar accuracy & vocabulary" },
        { key: "af5", html: "<strong>Thai & Social Studies:</strong> Reading comprehension, civic ethics & Thai history" },
        { key: "af6", html: "<strong>Vision & Vestibular Health:</strong> Protect eyesight (20/20 target) and maintain cardio fitness" }
      ],
      formulas: [
        { tag: "Projectile Range & Max Height", val: "R = (u²·sin2θ) ÷ g &nbsp;|&nbsp; H = (u²·sin²θ) ÷ 2g" },
        { tag: "Centripetal Force", val: "Fc = mv² ÷ r = mω²r" },
        { tag: "Logarithm Rules", val: "log(ab) = log a + log b &nbsp;|&nbsp; log(aⁿ) = n·log a" },
        { tag: "Bernoulli / Continuity", val: "A₁v₁ = A₂v₂ &nbsp;|&nbsp; P + ½ρv² + ρgh = constant" }
      ],
      standards: [
        { tag: "Pilot-Grade Vision Screening", val: "Strict visual acuity, depth perception, and color vision tests for Air Force candidates." },
        { tag: "8-Station Physical Benchmark", val: "Target 1,000m under 3:45 mins, 12+ pull-ups, 50+ sit-ups/push-ups & sub-45s 50m swim." },
        { tag: "Stage 2 Aptitude & Interview", val: "Includes spatial orientation aptitude test, psychological screening, and board interview." }
      ]
    },
    th: {
      examTitle: "สอบภาควิชาการนักเรียนเตรียมทหาร เหล่าทหารอากาศ",
      examNote: "ช่วงสอบรอบแรกโดยประมาณ: ปลาย มี.ค. – ต้น เม.ย. สามารถปรับวันสอบจริงของตนเองได้ด้านขวา",
      checklistTitle: "เช็กลิสต์เตรียมสอบเตรียมทหาร เหล่า ทอ. (นายเรืออากาศ)",
      checklistDesc: "ติดตามความคืบหน้าวิชาคณิต วิทย์ อังกฤษ และความพร้อมสายตา/ร่างกายสำหรับเหล่านักบิน",
      fitnessHint: "ประมาณการคะแนนพลศึกษารอบ 2 เหล่าทหารอากาศ (วิ่ง 1,000 ม., ดึงข้อ, ลุกนั่ง, ดันพื้น, ว่ายน้ำ 50 ม.)",
      checklist: [
        { key: "af1", html: "<strong>คณิตศาสตร์:</strong> ฟังก์ชัน เอกซ์โปเนนเชียล-ลอการิทึม เวกเตอร์ และสถิติ" },
        { key: "af2", html: "<strong>ฟิสิกส์ (โพรเจกไทล์และไฟฟ้า):</strong> การเคลื่อนที่วิถีโค้ง วงกลม วงจรไฟฟ้า และของไหล" },
        { key: "af3", html: "<strong>เคมีและวิทยาศาสตร์:</strong> แก๊ส อุณหพลศาสตร์ แบบจำลองอะตอม และวิทยาศาสตร์โลก" },
        { key: "af4", html: "<strong>ภาษาอังกฤษ (เน้นมาก):</strong> การอ่านบทความเชิงวิชาการ ไวยากรณ์ และคำศัพท์" },
        { key: "af5", html: "<strong>ภาษาไทยและสังคมศึกษา:</strong> การอ่านจับใจความ จริยธรรม และประวัติศาสตร์ไทย" },
        { key: "af6", html: "<strong>ดูแลสายตาและสมรรถภาพ:</strong> ถนอมสายตา (เกณฑ์ตรวจสายตาเข้มงวด) และฝึกความอึดหัวใจ" }
      ],
      formulas: [
        { tag: "การเคลื่อนที่แบบโพรเจกไทล์", val: "R = (u²·sin2θ) ÷ g &nbsp;|&nbsp; H = (u²·sin²θ) ÷ 2g" },
        { tag: "แรงสู่ศูนย์กลาง", val: "Fc = mv² ÷ r = mω²r" },
        { tag: "สมบัติลอการิทึม", val: "log(ab) = log a + log b &nbsp;|&nbsp; log(aⁿ) = n·log a" },
        { tag: "สมการความต่อเนื่องและแบร์นูลลี", val: "A₁v₁ = A₂v₂ &nbsp;|&nbsp; P + ½ρv² + ρgh = ค่าคงที่" }
      ],
      standards: [
        { tag: "ตรวจสายตาเกณฑ์นักบิน (ทอ.)", val: "ตรวจความคมชัดสายตา การมองภาพสามมิติ และตาบอดสีอย่างละเอียด" },
        { tag: "เกณฑ์พลศึกษา 8 สถานี", val: "ตั้งเป้าวิ่ง 1,000 ม. ต่ำกว่า 3:45 นาที, ดึงข้อ 12+, ลุกนั่ง/ดันพื้น 50+, ว่ายน้ำ 50 ม. ต่ำกว่า 45 วิ" },
        { tag: "สอบความถนัดและสัมภาษณ์รอบ 2", val: "มีการทดสอบมิติสัมพันธ์ แบบทดสอบจิตวิทยา และสัมภาษณ์คณะกรรมการ" }
      ]
    }
  }
};
