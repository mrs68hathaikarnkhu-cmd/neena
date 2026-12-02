import {
  ASSESSMENT_QUESTIONS,
  RESULT_CRITERIA_LIST,
} from '../data/assessmentCriteria';
import {
  AssessmentLogRecord,
  GenderCode,
  MemberRecord,
  MemberSession,
  SpreadsheetConnection,
} from '../types/health';
import { hashPassword, verifyPassword } from '../utils/crypto';

export const DATABASE_TITLE = 'DigestiveHealth_Database';

export const SHEET_TABS = {
  MEMBER: 'member',
  ASSESSMENT_LOG: 'ASSESSMENT_LOG',
  QUESTIONS: 'QUESTIONS',
  RESULT_CRITERIA: 'RESULT_CRITERIA',
} as const;

const MEMBER_HEADERS = [
  'member_id',
  'username',
  'password',
  'full_name',
  'gender',
  'age',
  'created_at',
];

const ASSESSMENT_LOG_HEADERS = [
  'log_id',
  'member_id',
  'criteria_id',
  'q1_to_q6_detail',
  'upper_gi_score',
  'lower_gi_score',
  'total_score',
  'risk_status',
  'assessed_at',
];

const QUESTIONS_HEADERS = [
  'question_id',
  'category',
  'title',
  'question_text',
  'max_score',
];

const CRITERIA_HEADERS = [
  'criteria_id',
  'min_score',
  'max_score',
  'risk_status',
  'color',
  'emoji',
  'recommendations',
];

export class SheetsAuthError extends Error {
  constructor(message = 'สิทธิ์การเชื่อมต่อ Google Sheets หมดอายุ กรุณาเข้าสู่ระบบ Google ใหม่อีกครั้ง') {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

async function apiFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  if (!accessToken) {
    throw new SheetsAuthError();
  }
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError();
  }

  const text = await res.text();
  let json: unknown = {};
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
  }

  if (!res.ok) {
    const errObj = json as { error?: { message?: string; status?: string } };
    const msg =
      errObj?.error?.message || `Google API error (${res.status})`;
    if (res.status === 403 && msg.toLowerCase().includes('insufficient')) {
      throw new SheetsAuthError('กรุณาอนุญาตสิทธิ์การเข้าถึง Google Sheets และลองใหม่อีกครั้ง');
    }
    throw new Error(msg);
  }

  return json as T;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error('รูปแบบลิงก์หรือรหัส Spreadsheet ID ไม่ถูกต้อง');
}

interface DriveFilesListResponse {
  files?: Array<{
    id: string;
    name: string;
    webViewLink?: string;
  }>;
}

export async function findAppSpreadsheet(
  accessToken: string
): Promise<SpreadsheetConnection | null> {
  const q = encodeURIComponent(
    `name='${DATABASE_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink)&orderBy=modifiedTime desc&pageSize=5`;
  const data = await apiFetch<DriveFilesListResponse>(url, accessToken);
  const first = data.files?.[0];
  if (!first) return null;

  return getSpreadsheetConnection(accessToken, first.id);
}

interface SpreadsheetMetadataResponse {
  spreadsheetId: string;
  spreadsheetUrl: string;
  properties?: { title?: string };
  sheets?: Array<{
    properties?: { sheetId?: number; title?: string };
  }>;
}

export async function getSpreadsheetConnection(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetConnection> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties`;

  const meta = await apiFetch<SpreadsheetMetadataResponse>(url, accessToken);
  const sheetNames =
    meta.sheets
      ?.map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)) ?? [];

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetUrl:
      meta.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`,
    title: meta.properties?.title || DATABASE_TITLE,
    sheetNames,
  };
}

export async function createAndInitializeSpreadsheet(
  accessToken: string
): Promise<SpreadsheetConnection> {
  const createPayload = {
    properties: {
      title: DATABASE_TITLE,
      locale: 'th_TH',
    },
    sheets: [
      { properties: { title: SHEET_TABS.MEMBER, gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: SHEET_TABS.ASSESSMENT_LOG, gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: SHEET_TABS.QUESTIONS, gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: SHEET_TABS.RESULT_CRITERIA, gridProperties: { frozenRowCount: 1 } } },
    ],
  };

  const created = await apiFetch<SpreadsheetMetadataResponse>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(createPayload),
    }
  );

  const spreadsheetId = created.spreadsheetId;
  await seedReferenceAndHeaderData(accessToken, spreadsheetId, created.sheets || []);

  return {
    spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: created.properties?.title || DATABASE_TITLE,
    sheetNames: [
      SHEET_TABS.MEMBER,
      SHEET_TABS.ASSESSMENT_LOG,
      SHEET_TABS.QUESTIONS,
      SHEET_TABS.RESULT_CRITERIA,
    ],
  };
}

export async function ensureSpreadsheetSchema(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetConnection> {
  const meta = await apiFetch<SpreadsheetMetadataResponse>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties`,
    accessToken
  );

  const existingTitles = new Set(
    (meta.sheets || [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const requiredTabs = [
    SHEET_TABS.MEMBER,
    SHEET_TABS.ASSESSMENT_LOG,
    SHEET_TABS.QUESTIONS,
    SHEET_TABS.RESULT_CRITERIA,
  ];

  const missingTabs = requiredTabs.filter((tab) => !existingTitles.has(tab));

  if (missingTabs.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: {
                title,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          })),
        }),
      }
    );
  }

  // Check if headers exist before seeding
  const memberCheck = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.MEMBER}!A1:G1`
  );
  const logCheck = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.ASSESSMENT_LOG}!A1:I1`
  );
  const questionsCheck = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.QUESTIONS}!A1:E2`
  );
  const criteriaCheck = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.RESULT_CRITERIA}!A1:G2`
  );

  const updates: Array<{ range: string; values: (string | number)[][] }> = [];

  if (memberCheck.length === 0) {
    updates.push({
      range: `${SHEET_TABS.MEMBER}!A1:G1`,
      values: [MEMBER_HEADERS],
    });
  }
  if (logCheck.length === 0) {
    updates.push({
      range: `${SHEET_TABS.ASSESSMENT_LOG}!A1:I1`,
      values: [ASSESSMENT_LOG_HEADERS],
    });
  }
  if (questionsCheck.length < 2) {
    updates.push({
      range: `${SHEET_TABS.QUESTIONS}!A1:E${ASSESSMENT_QUESTIONS.length + 1}`,
      values: [
        QUESTIONS_HEADERS,
        ...ASSESSMENT_QUESTIONS.map((q) => [
          q.question_id,
          q.category,
          q.title,
          q.question_text,
          q.max_score,
        ]),
      ],
    });
  }
  if (criteriaCheck.length < 2) {
    updates.push({
      range: `${SHEET_TABS.RESULT_CRITERIA}!A1:G${RESULT_CRITERIA_LIST.length + 1}`,
      values: [
        CRITERIA_HEADERS,
        ...RESULT_CRITERIA_LIST.map((c) => [
          c.criteria_id,
          c.min_score,
          c.max_score,
          c.risk_status,
          c.color_name_th,
          c.emoji,
          c.recommendations.join(' | '),
        ]),
      ],
    });
  }

  if (updates.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updates,
        }),
      }
    );
  }

  return getSpreadsheetConnection(accessToken, spreadsheetId);
}

async function seedReferenceAndHeaderData(
  accessToken: string,
  spreadsheetId: string,
  sheets: Array<{ properties?: { sheetId?: number; title?: string } }>
) {
  const data = [
    {
      range: `${SHEET_TABS.MEMBER}!A1:G1`,
      values: [MEMBER_HEADERS],
    },
    {
      range: `${SHEET_TABS.ASSESSMENT_LOG}!A1:I1`,
      values: [ASSESSMENT_LOG_HEADERS],
    },
    {
      range: `${SHEET_TABS.QUESTIONS}!A1:E${ASSESSMENT_QUESTIONS.length + 1}`,
      values: [
        QUESTIONS_HEADERS,
        ...ASSESSMENT_QUESTIONS.map((q) => [
          q.question_id,
          q.category,
          q.title,
          q.question_text,
          q.max_score,
        ]),
      ],
    },
    {
      range: `${SHEET_TABS.RESULT_CRITERIA}!A1:G${RESULT_CRITERIA_LIST.length + 1}`,
      values: [
        CRITERIA_HEADERS,
        ...RESULT_CRITERIA_LIST.map((c) => [
          c.criteria_id,
          c.min_score,
          c.max_score,
          c.risk_status,
          c.color_name_th,
          c.emoji,
          c.recommendations.join(' | '),
        ]),
      ],
    },
  ];

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data,
      }),
    }
  );

  // Format header rows with bold typography & clinical teal tint
  const formatRequests = sheets
    .filter((s) => s.properties?.sheetId !== undefined)
    .map((s) => ({
      repeatCell: {
        range: {
          sheetId: s.properties!.sheetId!,
          startRowIndex: 0,
          endRowIndex: 1,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.94, green: 0.99, blue: 0.98 },
            textFormat: {
              bold: true,
              foregroundColor: { red: 0.06, green: 0.46, blue: 0.43 },
            },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    }));

  if (formatRequests.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests: formatRequests }),
      }
    );
  }
}

interface ValuesResponse {
  values?: string[][];
}

async function readRange(
  accessToken: string,
  spreadsheetId: string,
  range: string
): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await apiFetch<ValuesResponse>(url, accessToken);
  return res.values || [];
}

async function appendRow(
  accessToken: string,
  spreadsheetId: string,
  range: string,
  row: (string | number)[]
): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  await apiFetch(url, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      values: [row],
    }),
  });
}

export async function fetchMembers(
  accessToken: string,
  spreadsheetId: string
): Promise<MemberRecord[]> {
  const rows = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.MEMBER}!A2:G`
  );
  return rows
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      member_id: Number.parseInt(r[0], 10) || 0,
      username: (r[1] || '').trim(),
      password: r[2] || '',
      full_name: (r[3] || '').trim(),
      gender: ((r[4] || 'O').trim().toUpperCase() as GenderCode) || 'O',
      age: Number.parseInt(r[5] || '0', 10) || 0,
      created_at: r[6] || '',
    }));
}

export interface RegisterMemberInput {
  username: string;
  password: string;
  full_name: string;
  gender: GenderCode;
  age: number;
}

export async function registerMember(
  accessToken: string,
  spreadsheetId: string,
  input: RegisterMemberInput
): Promise<MemberSession> {
  const cleanUsername = input.username.trim();
  const cleanFullName = input.full_name.trim();

  if (!/^[a-zA-Z0-9_.-]{4,30}$/.test(cleanUsername)) {
    throw new Error(
      'ชื่อผู้ใช้งาน (Username) ต้องมีความยาว 4–30 ตัวอักษร และใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข หรือ _ . -'
    );
  }
  if (input.password.length < 6) {
    throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
  }
  if (cleanFullName.length < 2) {
    throw new Error('กรุณากรอกชื่อ-นามสกุลให้ถูกต้อง');
  }
  if (!Number.isInteger(input.age) || input.age < 10 || input.age > 120) {
    throw new Error('กรุณากรอกอายุระหว่าง 10–120 ปี');
  }

  const existing = await fetchMembers(accessToken, spreadsheetId);
  const duplicate = existing.some(
    (m) => m.username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`ชื่อผู้ใช้งาน "${cleanUsername}" ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น`);
  }

  const nextId =
    existing.reduce((max, m) => (m.member_id > max ? m.member_id : max), 0) + 1;
  const passwordHash = await hashPassword(input.password);
  const createdAt = new Date().toISOString();

  await appendRow(accessToken, spreadsheetId, `${SHEET_TABS.MEMBER}!A:G`, [
    nextId,
    cleanUsername,
    passwordHash,
    cleanFullName,
    input.gender,
    input.age,
    createdAt,
  ]);

  return {
    member_id: nextId,
    username: cleanUsername,
    full_name: cleanFullName,
    gender: input.gender,
    age: input.age,
    created_at: createdAt,
  };
}

export async function authenticateMember(
  accessToken: string,
  spreadsheetId: string,
  username: string,
  password: string
): Promise<MemberSession> {
  const cleanUsername = username.trim();
  if (!cleanUsername || !password) {
    throw new Error('กรุณากรอกชื่อผู้ใช้งานและรหัสผ่านให้ครบถ้วน');
  }

  const members = await fetchMembers(accessToken, spreadsheetId);
  const found = members.find(
    (m) => m.username.toLowerCase() === cleanUsername.toLowerCase()
  );

  if (!found) {
    throw new Error('ไม่พบบัญชีผู้ใช้งานนี้ในระบบ หรือรหัสผ่านไม่ถูกต้อง');
  }

  const isMatch = await verifyPassword(password, found.password);
  if (!isMatch) {
    throw new Error('ไม่พบบัญชีผู้ใช้งานนี้ในระบบ หรือรหัสผ่านไม่ถูกต้อง');
  }

  return {
    member_id: found.member_id,
    username: found.username,
    full_name: found.full_name,
    gender: found.gender,
    age: found.age,
    created_at: found.created_at,
  };
}

export async function fetchAssessmentLogs(
  accessToken: string,
  spreadsheetId: string
): Promise<AssessmentLogRecord[]> {
  const rows = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.ASSESSMENT_LOG}!A2:I`
  );
  return rows
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      log_id: Number.parseInt(r[0], 10) || 0,
      member_id: Number.parseInt(r[1], 10) || 0,
      criteria_id: Number.parseInt(r[2], 10) || 1,
      q1_to_q6_detail: r[3] || '0,0,0,0,0,0',
      upper_gi_score: Number.parseInt(r[4], 10) || 0,
      lower_gi_score: Number.parseInt(r[5], 10) || 0,
      total_score: Number.parseInt(r[6], 10) || 0,
      risk_status: r[7] || '',
      assessed_at: r[8] || '',
    }))
    .sort(
      (a, b) =>
        new Date(b.assessed_at).getTime() - new Date(a.assessed_at).getTime()
    );
}

export interface SaveAssessmentInput {
  member_id: number;
  criteria_id: number;
  q1_to_q6_detail: string;
  upper_gi_score: number;
  lower_gi_score: number;
  total_score: number;
  risk_status: string;
}

export async function saveAssessmentLog(
  accessToken: string,
  spreadsheetId: string,
  input: SaveAssessmentInput
): Promise<AssessmentLogRecord> {
  const existing = await fetchAssessmentLogs(accessToken, spreadsheetId);
  const nextLogId =
    existing.reduce((max, item) => (item.log_id > max ? item.log_id : max), 0) +
    1;
  const assessedAt = new Date().toISOString();

  await appendRow(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.ASSESSMENT_LOG}!A:I`,
    [
      nextLogId,
      input.member_id,
      input.criteria_id,
      input.q1_to_q6_detail,
      input.upper_gi_score,
      input.lower_gi_score,
      input.total_score,
      input.risk_status,
      assessedAt,
    ]
  );

  return {
    log_id: nextLogId,
    member_id: input.member_id,
    criteria_id: input.criteria_id,
    q1_to_q6_detail: input.q1_to_q6_detail,
    upper_gi_score: input.upper_gi_score,
    lower_gi_score: input.lower_gi_score,
    total_score: input.total_score,
    risk_status: input.risk_status,
    assessed_at: assessedAt,
  };
}

export async function deleteAssessmentLog(
  accessToken: string,
  spreadsheetId: string,
  logId: number
): Promise<void> {
  const meta = await apiFetch<SpreadsheetMetadataResponse>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties`,
    accessToken
  );

  const sheet = meta.sheets?.find(
    (s) => s.properties?.title === SHEET_TABS.ASSESSMENT_LOG
  );
  const sheetId = sheet?.properties?.sheetId;
  if (sheetId === undefined) {
    throw new Error('ไม่พบตาราง ASSESSMENT_LOG ใน Google Sheets');
  }

  const rows = await readRange(
    accessToken,
    spreadsheetId,
    `${SHEET_TABS.ASSESSMENT_LOG}!A2:A`
  );

  const rowOffset = rows.findIndex(
    (r) => Number.parseInt(r[0] || '', 10) === logId
  );
  if (rowOffset === -1) {
    throw new Error(`ไม่พบข้อมูลประวัติรหัส #${logId} ใน Google Sheets`);
  }

  const zeroBasedRowIndex = rowOffset + 1; // +1 for header row at index 0

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: zeroBasedRowIndex,
                endIndex: zeroBasedRowIndex + 1,
              },
            },
          },
        ],
      }),
    }
  );
}
