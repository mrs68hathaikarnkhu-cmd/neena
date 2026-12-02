import {
  AssessmentCalculation,
  AssessmentQuestion,
  GenderCode,
  ResultCriteria,
  ScoreOption,
} from '../types/health';

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    question_id: 1,
    category: 'upper',
    categoryLabel: 'ทางเดินอาหารส่วนบน (Upper GI)',
    title: 'อาการปวดท้องหรือปวดมวนบริเวณลิ้นปี่',
    question_text: 'คุณมีอาการปวดแสบหรือปวดมวนท้องช่วงบนบ่อยเพียงใด?',
    max_score: 3,
  },
  {
    question_id: 2,
    category: 'upper',
    categoryLabel: 'ทางเดินอาหารส่วนบน (Upper GI)',
    title: 'อาการแสบร้อนกลางอก (กรดไหลย้อน)',
    question_text:
      'คุณมีอาการแสบร้อนบริเวณหน้าอกหรือมีน้ำรสเปรี้ยว/ขมไหลย้อนขึ้นมาในลำคอหรือไม่?',
    max_score: 3,
  },
  {
    question_id: 3,
    category: 'upper',
    categoryLabel: 'ทางเดินอาหารส่วนบน (Upper GI)',
    title: 'อาการท้องอืดและมีแก๊สในกระเพาะ',
    question_text:
      'คุณรู้สึกแน่นท้อง ท้องอืด มีลมในท้อง หรือเรอบ่อยหลังรับประทานอาหารหรือไม่?',
    max_score: 3,
  },
  {
    question_id: 4,
    category: 'lower',
    categoryLabel: 'ทางเดินอาหารส่วนล่างและอาการร่วม (Lower GI)',
    title: 'อาการคลื่นไส้หรือพะอืดพะอม',
    question_text:
      'คุณรู้สึกคลื่นไส้ อยากอาเจียน หรือเบื่ออาหารโดยไม่ทราบสาเหตุหรือไม่?',
    max_score: 3,
  },
  {
    question_id: 5,
    category: 'lower',
    categoryLabel: 'ทางเดินอาหารส่วนล่างและอาการร่วม (Lower GI)',
    title: 'อาการท้องผูก (ขับถ่ายยาก)',
    question_text:
      'คุณถ่ายอุจจาระน้อยกว่า 3 ครั้งต่อสัปดาห์ อุจจาระแข็ง หรือต้องออกแรงเบ่งมากหรือไม่?',
    max_score: 3,
  },
  {
    question_id: 6,
    category: 'lower',
    categoryLabel: 'ทางเดินอาหารส่วนล่างและอาการร่วม (Lower GI)',
    title: 'อาการท้องเสียหรือถ่ายเหลว',
    question_text:
      'คุณมีอาการถ่ายอุจจาระเหลวเป็นน้ำ หรือปวดถ่ายกะทันหันบ่อยครั้งหรือไม่?',
    max_score: 3,
  },
];

export const SCORE_OPTIONS: ScoreOption[] = [
  {
    score: 0,
    label: 'ไม่เคยมีอาการเลย',
    frequency: '0 วัน/เดือน',
    description: 'ไม่พบอาการดังกล่าวในช่วงที่ผ่านมา',
  },
  {
    score: 1,
    label: 'มีอาการเล็กน้อย / นานๆ ครั้ง',
    frequency: '1–3 วัน/เดือน',
    description: 'พบอาการเป็นครั้งคราว ไม่รบกวนชีวิตประจำวัน',
  },
  {
    score: 2,
    label: 'มีอาการปานกลาง / บ่อยครั้ง',
    frequency: '1–2 วัน/สัปดาห์',
    description: 'เริ่มพบอาการค่อนข้างบ่อย ควรสังเกตพฤติกรรม',
  },
  {
    score: 3,
    label: 'มีอาการรุนแรง / เกือบทุกวัน',
    frequency: 'มากกว่า 3 วัน/สัปดาห์',
    description: 'พบอาการบ่อยมากหรือรุนแรง ส่งผลต่อการใช้ชีวิต',
  },
];

export const RESULT_CRITERIA_LIST: ResultCriteria[] = [
  {
    criteria_id: 1,
    min_score: 0,
    max_score: 4,
    risk_status: 'สุขภาพระบบย่อยอาหารปกติ (ความเสี่ยงต่ำ)',
    short_label: 'ปกติ / ความเสี่ยงต่ำ',
    color_key: 'green',
    color_name_th: 'สีเขียว',
    emoji: '🌿',
    summary:
      'ระบบย่อยอาหารของคุณทำงานอยู่ในเกณฑ์สมดุลและแข็งแรง ยังไม่พบสัญญาณความผิดปกติที่น่ากังวล',
    recommendations: [
      'รับประทานอาหารให้ตรงเวลาทั้ง 3 มื้อ และเคี้ยวอาหารให้ละเอียดก่อนกลืน',
      'ดื่มน้ำสะอาดให้เพียงพออย่างน้อยวันละ 6–8 แก้ว เพื่อช่วยให้การขับถ่ายสม่ำเสมอ',
      'เน้นรับประทานผัก ผลไม้ และอาหารที่มีกากใยสูง รวมถึงโพรไบโอติกส์ตามธรรมชาติ',
      'ออกกำลังกายสม่ำเสมออย่างน้อยสัปดาห์ละ 150 นาที เพื่อกระตุ้นการเคลื่อนไหวของลำไส้',
    ],
  },
  {
    criteria_id: 2,
    min_score: 5,
    max_score: 9,
    risk_status: 'เริ่มมีภาวะเสี่ยงเล็กน้อย (ควรเฝ้าระวัง)',
    short_label: 'เสี่ยงเล็กน้อย',
    color_key: 'yellow',
    color_name_th: 'สีเหลือง',
    emoji: '🌤️',
    summary:
      'เริ่มมีอาการรบกวนระบบทางเดินอาหารเป็นระยะ ซึ่งมักสัมพันธ์กับพฤติกรรมการรับประทานอาหารและความเครียด',
    recommendations: [
      'หลีกเลี่ยงอาหารรสจัด ของทอด อาหารไขมันสูง ชา กาแฟ และน้ำอัดลม',
      'ไม่ควรนอนราบหรือเอนตัวทันทีหลังรับประทานอาหาร ควรเว้นระยะอย่างน้อย 2–3 ชั่วโมง',
      'แบ่งมื้ออาหารให้พอดีคำ หลีกเลี่ยงการทานอิ่มจัดในมื้อเดียว โดยเฉพาะมื้อเย็น',
      'ผ่อนคลายความเครียด พักผ่อนให้เพียงพอ และกลับมาทำแบบประเมินซ้ำในอีก 2 สัปดาห์',
    ],
  },
  {
    criteria_id: 3,
    min_score: 10,
    max_score: 14,
    risk_status: 'มีความเสี่ยงปานกลาง (ควรปรับพฤติกรรมเร่งด่วน)',
    short_label: 'เสี่ยงปานกลาง',
    color_key: 'orange',
    color_name_th: 'สีส้ม',
    emoji: '⚠️',
    summary:
      'อาการระบบย่อยอาหารเกิดขึ้นค่อนข้างบ่อยและอาจเริ่มส่งผลต่อคุณภาพชีวิต ควรปรับพฤติกรรมอย่างจริงจัง',
    recommendations: [
      'จดบันทึกชนิดอาหารและเวลาที่เกิดอาการ เพื่อหลีกเลี่ยงตัวกระตุ้นกรดไหลย้อนหรือท้องอืด',
      'งดเครื่องดื่มแอลกอฮอล์ บุหรี่ อาหารหมักดอง และยาแก้ปวดกลุ่ม NSAIDs โดยไม่จำเป็น',
      'จัดตารางขับถ่ายให้เป็นเวลา ไม่กลั้นอุจจาระ และเพิ่มใยอาหารแบบละลายน้ำ',
      'หากปรับพฤติกรรมแล้วอาการไม่ดีขึ้นภายใน 1–2 สัปดาห์ ควรปรึกษาแพทย์หรือเภสัชกร',
    ],
  },
  {
    criteria_id: 4,
    min_score: 15,
    max_score: 18,
    risk_status: 'มีความเสี่ยงสูง (ควรพบแพทย์เพื่อตรวจวินิจฉัย)',
    short_label: 'เสี่ยงสูง',
    color_key: 'red',
    color_name_th: 'สีแดง',
    emoji: '🚨',
    summary:
      'พบอาการทางระบบย่อยอาหารในระดับรุนแรงหรือเกิดบ่อยเกือบทุกวัน แนะนำให้เข้ารับการตรวจจากแพทย์ผู้เชี่ยวชาญ',
    recommendations: [
      'ควรนัดพบแพทย์หรือคลินิกอายุรกรรมระบบทางเดินอาหารเพื่อรับการตรวจประเมินอย่างละเอียด',
      'สังเกตสัญญาณอันตรายร่วมด้วย เช่น ปวดท้องรุนแรง ถ่ายดำ/เป็นเลือด กลืนลำบาก หรือน้ำหนักลดผิดปกติ (หากพบควรรีบพบแพทย์ทันที)',
      'หลีกเลี่ยงการซื้อยาลดกรดหรือยาแก้ปวดมารับประทานต่อเนื่องเองเป็นเวลานานโดยไม่ปรึกษาแพทย์',
      'รับประทานอาหารอ่อน ย่อยง่าย ปริมาณน้อยแต่บ่อยครั้ง และพักผ่อนให้เพียงพอระหว่างรอพบแพทย์',
    ],
  },
];

export function getCriteriaByScore(totalScore: number): ResultCriteria {
  const found = RESULT_CRITERIA_LIST.find(
    (c) => totalScore >= c.min_score && totalScore <= c.max_score
  );
  return found ?? RESULT_CRITERIA_LIST[RESULT_CRITERIA_LIST.length - 1];
}

export function getCriteriaById(criteriaId: number): ResultCriteria {
  return (
    RESULT_CRITERIA_LIST.find((c) => c.criteria_id === criteriaId) ??
    RESULT_CRITERIA_LIST[0]
  );
}

export function calculateAssessment(
  answerMap: Record<number, number | undefined>
): { valid: true; result: AssessmentCalculation } | { valid: false; missingIds: number[] } {
  const missingIds: number[] = [];
  const answers: number[] = [];

  for (const q of ASSESSMENT_QUESTIONS) {
    const val = answerMap[q.question_id];
    if (val === undefined || val === null || Number.isNaN(val) || val < 0 || val > 3) {
      missingIds.push(q.question_id);
    } else {
      answers.push(val);
    }
  }

  if (missingIds.length > 0) {
    return { valid: false, missingIds };
  }

  const upper_gi_score = answers[0] + answers[1] + answers[2];
  const lower_gi_score = answers[3] + answers[4] + answers[5];
  const total_score = upper_gi_score + lower_gi_score;
  const criteria = getCriteriaByScore(total_score);

  return {
    valid: true,
    result: {
      answers,
      q1_to_q6_detail: answers.join(','),
      upper_gi_score,
      lower_gi_score,
      total_score,
      criteria,
    },
  };
}

export function parseQ1ToQ6Detail(detail: string): number[] {
  if (!detail) return [0, 0, 0, 0, 0, 0];
  const parts = detail.split(',').map((s) => {
    const n = Number.parseInt(s.trim(), 10);
    return Number.isNaN(n) ? 0 : Math.max(0, Math.min(3, n));
  });
  while (parts.length < 6) parts.push(0);
  return parts.slice(0, 6);
}

export function formatGenderLabel(gender: GenderCode | string): string {
  if (gender === 'M') return 'ชาย';
  if (gender === 'F') return 'หญิง';
  return 'อื่นๆ';
}

export function formatThaiDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
