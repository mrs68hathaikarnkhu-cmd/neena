export type GenderCode = 'M' | 'F' | 'O';

export interface MemberRecord {
  member_id: number;
  username: string;
  password: string; // Stored as PBKDF2 salted hash in Google Sheets
  full_name: string;
  gender: GenderCode;
  age: number;
  created_at: string;
}

export interface MemberSession {
  member_id: number;
  username: string;
  full_name: string;
  gender: GenderCode;
  age: number;
  created_at: string;
}

export interface AssessmentQuestion {
  question_id: number;
  category: 'upper' | 'lower';
  categoryLabel: string;
  title: string;
  question_text: string;
  max_score: number;
}

export interface ScoreOption {
  score: 0 | 1 | 2 | 3;
  label: string;
  frequency: string;
  description: string;
}

export type RiskColorKey = 'green' | 'yellow' | 'orange' | 'red';

export interface ResultCriteria {
  criteria_id: 1 | 2 | 3 | 4;
  min_score: number;
  max_score: number;
  risk_status: string;
  short_label: string;
  color_key: RiskColorKey;
  color_name_th: string;
  emoji: string;
  summary: string;
  recommendations: string[];
}

export interface AssessmentLogRecord {
  log_id: number;
  member_id: number;
  criteria_id: number;
  q1_to_q6_detail: string;
  upper_gi_score: number;
  lower_gi_score: number;
  total_score: number;
  risk_status: string;
  assessed_at: string;
}

export interface AssessmentCalculation {
  answers: number[];
  q1_to_q6_detail: string;
  upper_gi_score: number;
  lower_gi_score: number;
  total_score: number;
  criteria: ResultCriteria;
}

export interface SpreadsheetConnection {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetNames: string[];
}
