/**
 * API layer — communicates with FastAPI backend.
 * Falls back to built-in mock responses when backend is unreachable.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// ── Types ──────────────────────────────────────────────────────────
export interface ChatPayload {
  message: string;
  context?: string;
}

export interface ChatResult {
  response: string;
  source: 'ollama' | 'mock';
}

export interface GenerateCOsPayload {
  course_name: string;
  course_code: string;
  programme: string;
  level?: string;
}

export interface COPOMappingPayload {
  course_code: string;
  cos: string[];
  pos: string[];
}

export interface BloomAnalysisPayload {
  cos: string[];
}

export interface SyllabusInfo {
  level: string;
  programme: string;
  course: string;
}

export interface GenerateSectionPayload {
  info: SyllabusInfo;
  context?: string;
  unit_num?: number;
  unit_title?: string;
}

export interface SyllabusResult {
  result: string;
  source: 'ollama' | 'mock';
}

export interface ExportSyllabusPayload {
  info: SyllabusInfo;
  sections: {
    objectives: string;
    units: string[];
    outcomes: string;
    textbooks: string;
    ref_books: string;
    youtube: string;
  };
}

// ── Mock fallbacks (used when backend is unreachable) ──────────────
const MOCK_RESPONSES: Record<string, string> = {
  'generate cos': `Here are AI-generated Course Outcomes:\n\n**CO1:** Understand the fundamental concepts and principles of the course domain.\n**CO2:** Apply analytical techniques to solve problems in the course context.\n**CO3:** Analyze and evaluate different approaches and methodologies.\n**CO4:** Design solutions using course methodologies for real-world problems.\n**CO5:** Evaluate the effectiveness of implementations using appropriate metrics.\n\nWould you like me to map these to Program Outcomes?`,
  'map co': `**CO-PO Mapping Generated:**\n\n| | PO1 | PO2 | PO3 | PO4 | PO5 |\n|---|---|---|---|---|---|\n| CO1 | 3 | 2 | 1 | - | 2 |\n| CO2 | 2 | 3 | 2 | 1 | - |\n| CO3 | 1 | 2 | 3 | 2 | 1 |\n| CO4 | - | 1 | 2 | 3 | 2 |\n| CO5 | 2 | - | 1 | 2 | 3 |\n\n**Coverage:** 85% of POs addressed\n**Recommendation:** Strong mapping overall. Consider strengthening CO1-PO4 connection.`,
  'bloom': `**Bloom's Taxonomy Distribution:**\n\n🔵 Remember: 15% (3 COs)\n🔵 Understand: 20% (4 COs)\n🟣 Apply: 25% (5 COs)\n🟠 Analyze: 20% (4 COs)\n🔴 Evaluate: 10% (2 COs)\n🟢 Create: 10% (2 COs)\n\n**Recommendation:** Good balance overall. Consider increasing higher-order COs (Evaluate & Create) to meet NBA requirements.`,
  'curriculum': `**Curriculum Improvement Suggestions:**\n\n1. **Increase practical components** — Add more lab-based COs to strengthen PO5 mapping\n2. **Balance Bloom's levels** — Current distribution leans toward lower-order thinking\n3. **Cross-course alignment** — Ensure progressive complexity across semesters\n4. **Industry relevance** — Consider adding COs related to emerging technologies\n5. **Assessment alignment** — Map each CO to specific assessment methods\n\nWould you like detailed recommendations for any specific course?`,
  'semester': `**Semester Curriculum Overview:**\n\n📚 6 courses configured\n📊 31 Course Outcomes defined\n🔗 24 CO-PO mappings completed\n⚡ 78% overall completion rate\n\n**Action Items:**\n- 3 courses pending review\n- 2 courses need CO-PO mapping\n- 1 course requires Bloom's rebalancing`,
  'default': `I'd be happy to help with your curriculum question! Based on NBA/AICTE guidelines, here are some insights:\n\n1. **Course Outcomes** should use measurable Bloom's verbs\n2. **CO-PO Mapping** should cover at least 80% of Programme Outcomes\n3. **Bloom's Distribution** should balance higher-order and lower-order thinking\n\nWould you like me to elaborate on any of these points?`,
};

// ── Mock syllabus sections (mirror backend mocks) ──────────────────
const MOCK_SYLLABUS: Record<string, string> = {
  objectives: "Course Objectives:\n1. To understand the fundamental concepts and theoretical foundations of the course domain.\n2. To analyze and apply core methodologies to solve standard engineering problems.\n3. To implement practical solutions using industry-relevant tools and techniques.\n4. To evaluate the effectiveness of various approaches through comparative study.\n5. To design innovative solutions incorporating emerging trends and best practices.",
  unit_titles: "UNIT – I: Introduction and Fundamentals\nUNIT – II: Core Concepts and Principles\nUNIT – III: Advanced Techniques and Methods\nUNIT – IV: Applications and Case Studies\nUNIT – V: Emerging Trends and Future Directions",
  unit: "UNIT – I: Introduction:  Overview and Scope, Basic Definitions, Key Terminology, Historical Background, Classification and Types, Underlying Principles, Mathematical Foundations, Comparison of Approaches, Standard Algorithms, Practical Considerations.",
  outcomes: "Course Outcomes:\nCO1: Apply fundamental concepts to identify and formulate engineering problems.\nCO2: Analyze system architectures using appropriate analytical frameworks.\nCO3: Design solutions meeting specified requirements and constraints.\nCO4: Evaluate performance of implementations using standard metrics.\nCO5: Create innovative prototypes integrating multiple domain techniques.",
  textbooks: 'Suggested Textbooks:\n1. Author A, "Foundations of the Subject", Publisher, 5th Edition, 2022\n2. Author B, "Advanced Topics in the Domain", Publisher, 3rd Edition, 2021\n3. Author C, "Practical Applications Guide", Publisher, 2nd Edition, 2023',
  ref_books: 'Suggested Reference Books:\n1. Author D, "Comprehensive Handbook", Publisher, 4th Edition, 2020\n2. Author E, "Research Perspectives", Publisher, 1st Edition, 2022\n3. Author F, "Problem Solving Approach", Publisher, 6th Edition, 2021',
  youtube: "Relevant YouTube Resources:\n1. NPTEL Official - Comprehensive lecture series - https://nptel.ac.in\n2. MIT OpenCourseWare - Advanced concepts - https://ocw.mit.edu\n3. Neso Academy - Fundamentals explained - https://youtube.com/@nesoacademy\n4. freeCodeCamp - Practical tutorials - https://youtube.com/@freecodecamp",
};

function getMockResponse(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('generate') && lower.includes('co')) return MOCK_RESPONSES['generate cos'];
  if (lower.includes('map') && (lower.includes('co') || lower.includes('po'))) return MOCK_RESPONSES['map co'];
  if (lower.includes('bloom')) return MOCK_RESPONSES['bloom'];
  if (lower.includes('curriculum') || lower.includes('improve') || lower.includes('suggest')) return MOCK_RESPONSES['curriculum'];
  if (lower.includes('semester') || lower.includes('overview')) return MOCK_RESPONSES['semester'];
  return MOCK_RESPONSES['default'];
}

// ── API calls ──────────────────────────────────────────────────────

async function safeFetch<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function sendChatMessage(payload: ChatPayload): Promise<ChatResult> {
  try {
    return await safeFetch<ChatResult>('/api/chat', payload);
  } catch {
    // Mock fallback
    return { response: getMockResponse(payload.message), source: 'mock' };
  }
}

export async function generateCOs(payload: GenerateCOsPayload): Promise<{ cos: string[]; source: string }> {
  try {
    return await safeFetch('/api/generate-cos', payload);
  } catch {
    const cos = [
      `CO1: Understand the fundamental concepts and principles of ${payload.course_name}.`,
      `CO2: Apply analytical techniques to solve problems related to ${payload.course_name}.`,
      `CO3: Analyze and evaluate different approaches in ${payload.course_name} domain.`,
      `CO4: Design solutions using ${payload.course_name} methodologies for real-world problems.`,
      `CO5: Evaluate the effectiveness of ${payload.course_name} implementations using appropriate metrics.`,
    ];
    return { cos, source: 'mock' };
  }
}

export async function mapCOPO(payload: COPOMappingPayload) {
  try {
    return await safeFetch('/api/map-copo', payload);
  } catch {
    return {
      mapping: [
        { co: 'CO1', po1: 3, po2: 2, po3: 1, po4: 0, po5: 2 },
        { co: 'CO2', po1: 2, po2: 3, po3: 2, po4: 1, po5: 0 },
        { co: 'CO3', po1: 1, po2: 2, po3: 3, po4: 2, po5: 1 },
        { co: 'CO4', po1: 0, po2: 1, po3: 2, po4: 3, po5: 2 },
        { co: 'CO5', po1: 2, po2: 0, po3: 1, po4: 2, po5: 3 },
      ],
      coverage: '80%',
      source: 'mock',
    };
  }
}

export async function analyzeBloom(payload: BloomAnalysisPayload) {
  try {
    return await safeFetch('/api/analyze-bloom', payload);
  } catch {
    return {
      distribution: {
        Remember: { count: 3, percentage: 15, verbs: ['Define', 'List', 'Recall'] },
        Understand: { count: 4, percentage: 20, verbs: ['Explain', 'Describe', 'Summarize', 'Interpret'] },
        Apply: { count: 5, percentage: 25, verbs: ['Implement', 'Use', 'Execute', 'Solve', 'Demonstrate'] },
        Analyze: { count: 4, percentage: 20, verbs: ['Compare', 'Differentiate', 'Examine', 'Categorize'] },
        Evaluate: { count: 2, percentage: 10, verbs: ['Assess', 'Justify'] },
        Create: { count: 2, percentage: 10, verbs: ['Design', 'Develop'] },
      },
      recommendation: 'Consider increasing higher-order COs (Evaluate & Create) to meet NBA norms.',
      source: 'mock',
    };
  }
}

export async function checkHealth(): Promise<{ status: string; ollama: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.json();
  } catch {
    return { status: 'ok', ollama: 'unavailable' };
  }
}

// ── Syllabus Generator — one function per generation step ──────────

async function syllabusFetch(endpoint: string, payload: GenerateSectionPayload, mockKey: string): Promise<SyllabusResult> {
  try {
    return await safeFetch<SyllabusResult>(`/api/syllabus/${endpoint}`, payload);
  } catch {
    return { result: MOCK_SYLLABUS[mockKey] || '', source: 'mock' };
  }
}

export async function syllabusGenerateObjectives(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-objectives', payload, 'objectives');
}

export async function syllabusGenerateUnitTitles(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-unit-titles', payload, 'unit_titles');
}

export async function syllabusGenerateUnit(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  try {
    return await safeFetch<SyllabusResult>('/api/syllabus/generate-unit', payload);
  } catch {
    // Build a unit-specific mock using the actual unit_num and unit_title from the payload
    const roman = ['I', 'II', 'III', 'IV', 'V'];
    const num = payload.unit_num ?? 1;
    const r = num <= 5 ? roman[num - 1] : String(num);
    const title = payload.unit_title ?? 'Introduction';
    return {
      result: `UNIT – ${r}: ${title}:  Overview and Scope, Basic Definitions, Key Terminology, Historical Background, Classification and Types, Underlying Principles, Mathematical Foundations, Comparison of Approaches, Standard Algorithms, Practical Considerations.`,
      source: 'mock',
    };
  }
}

export async function syllabusGenerateOutcomes(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-outcomes', payload, 'outcomes');
}

export async function syllabusGenerateTextbooks(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-textbooks', payload, 'textbooks');
}

export async function syllabusGenerateRefBooks(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-refbooks', payload, 'ref_books');
}

export async function syllabusGenerateYoutube(payload: GenerateSectionPayload): Promise<SyllabusResult> {
  return syllabusFetch('generate-youtube', payload, 'youtube');
}

export async function syllabusExport(payload: ExportSyllabusPayload): Promise<{ file_path: string; filename: string }> {
  return safeFetch('/api/syllabus/export', payload);
}
