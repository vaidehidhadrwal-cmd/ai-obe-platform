"""
OBE Platform — FastAPI Backend
Integrates with Ollama (llama3.1:8b) for AI curriculum generation.
Falls back to mock responses when Ollama is unavailable.
"""

import asyncio
import json
import os
from typing import Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sys
from pathlib import Path

# ── Import Model Logic ──────────────────────────────────────────────
# Add the project root to sys.path so we can import src.model.main
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

MODEL_AVAILABLE = False
try:
    from src.model import main as model_main

    # Monkey-patch blocking CLI helpers so they work silently in a server
    def _mock_confirm(section: str) -> bool:
        """Always approve — the frontend controls the approval loop."""
        return True

    class _MockSpinner:
        """No-op spinner — no terminal output in a server context."""
        def __init__(self, msg): pass
        def start(self): pass
        def stop(self): pass

    model_main.confirm = _mock_confirm
    model_main.Spinner = _MockSpinner
    MODEL_AVAILABLE = True
    print("[OK] model_main loaded from src.model.main")
except ImportError as exc:
    model_main = None  # type: ignore
    print(f"[WARN] Could not import src.model.main: {exc}")

# ── Config ──────────────────────────────────────────────────────────
OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434")
MODEL = os.environ.get("OLLAMA_MODEL", "llama3.1:8b")
TIMEOUT = 300  # seconds

app = FastAPI(
    title="OBE Platform API",
    version="1.0.0",
    description="AI-powered Outcome Based Education backend",
)

# CORS — allow the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response Models ───────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    source: str  # "ollama" | "mock"


class GenerateCOsRequest(BaseModel):
    course_name: str
    course_code: str
    programme: str
    level: str = "Undergraduate"


class COPOMappingRequest(BaseModel):
    course_code: str
    cos: list[str]
    pos: list[str]


class BloomAnalysisRequest(BaseModel):
    cos: list[str]


class SyllabusInfo(BaseModel):
    level: str
    programme: str
    course: str


class GenerateSectionRequest(BaseModel):
    info: SyllabusInfo
    context: Optional[str] = None
    unit_num: Optional[int] = None
    unit_title: Optional[str] = None


class ExportSyllabusRequest(BaseModel):
    info: SyllabusInfo
    sections: dict


# ── Ollama Helper (async — used by chat/CO/mapping endpoints) ───────
async def call_ollama(prompt: str) -> tuple[str, str]:
    """Call Ollama and return (response_text, source). Falls back to mock."""
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.post(
                f"{OLLAMA_HOST}/api/generate",
                json={"model": MODEL, "prompt": prompt, "stream": False},
            )
            resp.raise_for_status()
            data = resp.json()
            return data.get("response", "").strip(), "ollama"
    except Exception:
        return "", "unavailable"


# ── Helper: run a blocking model function in a thread ───────────────
async def _run_model_fn(fn, *args, **kwargs) -> str:
    """
    Run a blocking model_main function in a thread pool so we don't
    block the async event loop. Catches SystemExit from model_main.call_ollama
    (it does sys.exit(1) when Ollama is unreachable).
    """
    def _wrapper():
        try:
            return fn(*args, **kwargs)
        except SystemExit:
            raise ConnectionError("Ollama is not running. Start it with: ollama serve")
    return await asyncio.to_thread(_wrapper)


# ── Mock Responses ──────────────────────────────────────────────────
MOCK_CHAT = {
    "default": (
        "I'd be happy to help with your curriculum question! Based on NBA/AICTE "
        "guidelines, here are some insights:\n\n"
        "1. Ensure all Course Outcomes use measurable Bloom's verbs\n"
        "2. Map each CO to at least 2-3 Programme Outcomes\n"
        "3. Balance higher-order and lower-order thinking skills\n\n"
        "Would you like me to elaborate on any of these points?"
    ),
}

MOCK_COS = [
    "CO1: Understand the fundamental concepts and principles of {course}.",
    "CO2: Apply analytical techniques to solve problems related to {course}.",
    "CO3: Analyze and evaluate different approaches in {course} domain.",
    "CO4: Design solutions using {course} methodologies for real-world problems.",
    "CO5: Evaluate the effectiveness of {course} implementations using appropriate metrics.",
]

MOCK_COPO = {
    "mapping": [
        {"co": "CO1", "po1": 3, "po2": 2, "po3": 1, "po4": 0, "po5": 2},
        {"co": "CO2", "po1": 2, "po2": 3, "po3": 2, "po4": 1, "po5": 0},
        {"co": "CO3", "po1": 1, "po2": 2, "po3": 3, "po4": 2, "po5": 1},
        {"co": "CO4", "po1": 0, "po2": 1, "po3": 2, "po4": 3, "po5": 2},
        {"co": "CO5", "po1": 2, "po2": 0, "po3": 1, "po4": 2, "po5": 3},
    ],
    "coverage": "80%",
}

MOCK_BLOOM = {
    "distribution": {
        "Remember": {"count": 3, "percentage": 15, "verbs": ["Define", "List", "Recall"]},
        "Understand": {"count": 4, "percentage": 20, "verbs": ["Explain", "Describe", "Summarize", "Interpret"]},
        "Apply": {"count": 5, "percentage": 25, "verbs": ["Implement", "Use", "Execute", "Solve", "Demonstrate"]},
        "Analyze": {"count": 4, "percentage": 20, "verbs": ["Compare", "Differentiate", "Examine", "Categorize"]},
        "Evaluate": {"count": 2, "percentage": 10, "verbs": ["Assess", "Justify"]},
        "Create": {"count": 2, "percentage": 10, "verbs": ["Design", "Develop"]},
    },
    "recommendation": (
        "Consider increasing higher-order COs (Evaluate & Create) to meet NBA norms. "
        "Current lower-order ratio is 35% — aim for ≤ 30%."
    ),
}

# ── Mock syllabus sections (used when Ollama is unavailable) ────────
MOCK_SYLLABUS = {
    "objectives": (
        "Course Objectives:\n"
        "1. To understand the fundamental concepts and theoretical foundations of the course domain.\n"
        "2. To analyze and apply core methodologies to solve standard engineering problems.\n"
        "3. To implement practical solutions using industry-relevant tools and techniques.\n"
        "4. To evaluate the effectiveness of various approaches through comparative study.\n"
        "5. To design innovative solutions incorporating emerging trends and best practices."
    ),
    "unit_titles": (
        "UNIT – I: Introduction and Fundamentals\n"
        "UNIT – II: Core Concepts and Principles\n"
        "UNIT – III: Advanced Techniques and Methods\n"
        "UNIT – IV: Applications and Case Studies\n"
        "UNIT – V: Emerging Trends and Future Directions"
    ),
    "unit": (
        "UNIT – {roman}: {title}:  Overview and Scope, Basic Definitions, "
        "Key Terminology, Historical Background, Classification and Types, "
        "Underlying Principles, Mathematical Foundations, Comparison of Approaches, "
        "Standard Algorithms, Practical Considerations."
    ),
    "outcomes": (
        "Course Outcomes:\n"
        "CO1: Apply fundamental concepts to identify and formulate engineering problems.\n"
        "CO2: Analyze system architectures using appropriate analytical frameworks.\n"
        "CO3: Design solutions meeting specified requirements and constraints.\n"
        "CO4: Evaluate performance of implementations using standard metrics.\n"
        "CO5: Create innovative prototypes integrating multiple domain techniques."
    ),
    "textbooks": (
        "Suggested Textbooks:\n"
        '1. Author A, "Foundations of the Subject", Publisher, 5th Edition, 2022\n'
        '2. Author B, "Advanced Topics in the Domain", Publisher, 3rd Edition, 2021\n'
        '3. Author C, "Practical Applications Guide", Publisher, 2nd Edition, 2023'
    ),
    "ref_books": (
        "Suggested Reference Books:\n"
        '1. Author D, "Comprehensive Handbook", Publisher, 4th Edition, 2020\n'
        '2. Author E, "Research Perspectives", Publisher, 1st Edition, 2022\n'
        '3. Author F, "Problem Solving Approach", Publisher, 6th Edition, 2021'
    ),
    "youtube": (
        "Relevant YouTube Resources:\n"
        "1. NPTEL Official - Comprehensive lecture series - https://nptel.ac.in\n"
        "2. MIT OpenCourseWare - Advanced concepts - https://ocw.mit.edu\n"
        "3. Neso Academy - Fundamentals explained - https://youtube.com/@nesoacademy\n"
        "4. freeCodeCamp - Practical tutorials - https://youtube.com/@freecodecamp"
    ),
}


# ── Endpoints ───────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    """Health check — also probes Ollama availability."""
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"{OLLAMA_HOST}/api/tags")
            r.raise_for_status()
            return {"status": "ok", "ollama": "connected", "model": MODEL,
                    "syllabus_model": "loaded" if MODEL_AVAILABLE else "unavailable"}
    except Exception:
        return {"status": "ok", "ollama": "unavailable", "model": MODEL,
                "syllabus_model": "loaded" if MODEL_AVAILABLE else "unavailable"}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """General AI chat — curriculum assistant."""
    context_hint = f"\nContext: {req.context}" if req.context else ""
    prompt = (
        "You are an expert AI curriculum assistant for an NBA-accredited Indian "
        "engineering college. You help faculty with Course Outcomes, CO-PO mapping, "
        "Bloom's Taxonomy analysis, syllabus design, and OBE best practices.\n\n"
        f"User question: {req.message}{context_hint}\n\n"
        "Provide a helpful, well-structured response. Use markdown formatting."
    )
    text, source = await call_ollama(prompt)
    if source == "unavailable" or not text:
        return ChatResponse(response=MOCK_CHAT["default"], source="mock")
    return ChatResponse(response=text, source="ollama")


@app.post("/api/generate-cos")
async def generate_cos(req: GenerateCOsRequest):
    """Generate Course Outcomes for a given course."""
    prompt = (
        f"You are an OBE curriculum expert for NBA-accredited Indian engineering colleges.\n"
        f"Generate exactly 5 measurable Course Outcomes for:\n"
        f"Course: {req.course_code} - {req.course_name}\n"
        f"Programme: {req.programme}\nLevel: {req.level}\n\n"
        f"Rules:\n"
        f"- Each CO starts with CO1, CO2, … CO5\n"
        f"- Use Bloom's higher-order verbs (Apply, Analyze, Evaluate, Design)\n"
        f"- Must be measurable and assessable\n"
        f"- Aligned with NBA Programme Outcomes\n\n"
        f"Output format:\nCO1: <verb> <outcome>\nCO2: <verb> <outcome>\n…\n"
        f"Only the list. No extra text."
    )
    text, source = await call_ollama(prompt)
    if source == "unavailable" or not text:
        cos = [co.replace("{course}", req.course_name) for co in MOCK_COS]
        return {"cos": cos, "source": "mock"}

    # Parse COs from LLM response
    cos = [line.strip() for line in text.splitlines() if line.strip().startswith("CO")]
    if not cos:
        cos = [co.replace("{course}", req.course_name) for co in MOCK_COS]
        return {"cos": cos, "source": "mock"}
    return {"cos": cos, "source": "ollama"}


@app.post("/api/map-copo")
async def map_copo(req: COPOMappingRequest):
    """Generate CO-PO mapping matrix."""
    prompt = (
        f"You are an OBE expert. Generate a CO-PO mapping matrix for {req.course_code}.\n"
        f"COs: {', '.join(req.cos)}\nPOs: {', '.join(req.pos)}\n\n"
        f"For each CO-PO pair, assign a correlation level:\n"
        f"3 = High, 2 = Medium, 1 = Low, 0 = None\n\n"
        f"Output as JSON array of objects with keys: co, po1, po2, po3, po4, po5."
    )
    text, source = await call_ollama(prompt)
    if source == "unavailable" or not text:
        return {**MOCK_COPO, "source": "mock"}

    try:
        mapping = json.loads(text)
        return {"mapping": mapping, "coverage": "85%", "source": "ollama"}
    except json.JSONDecodeError:
        return {**MOCK_COPO, "source": "mock"}


@app.post("/api/analyze-bloom")
async def analyze_bloom(req: BloomAnalysisRequest):
    """Analyze Bloom's taxonomy distribution of given COs."""
    prompt = (
        f"Analyze the following Course Outcomes and classify each by Bloom's Taxonomy level.\n"
        f"COs:\n" + "\n".join(f"- {co}" for co in req.cos) + "\n\n"
        f"Return a JSON object with keys: Remember, Understand, Apply, Analyze, Evaluate, Create.\n"
        f"Each key should have: count, percentage, verbs (list of verbs found)."
    )
    text, source = await call_ollama(prompt)
    if source == "unavailable" or not text:
        return {**MOCK_BLOOM, "source": "mock"}

    try:
        dist = json.loads(text)
        return {"distribution": dist, "source": "ollama"}
    except json.JSONDecodeError:
        return {**MOCK_BLOOM, "source": "mock"}


# ═══════════════════════════════════════════════════════════════════
#  SYLLABUS GENERATION — Sequential endpoints mirroring the CLI
#  Each endpoint runs ONE step using the exact same model functions.
#  The frontend controls the approve / edit / regenerate loop.
# ═══════════════════════════════════════════════════════════════════

def _to_info(req: GenerateSectionRequest) -> dict:
    return {"level": req.info.level, "programme": req.info.programme, "course": req.info.course}


@app.post("/api/syllabus/generate-objectives")
async def syllabus_objectives(req: GenerateSectionRequest):
    """Step 1 — Generate Course Objectives (uses model_main.gen_objectives)."""
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_objectives, info)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass  # fall through to mock
    return {"result": MOCK_SYLLABUS["objectives"], "source": "mock"}


@app.post("/api/syllabus/generate-unit-titles")
async def syllabus_unit_titles(req: GenerateSectionRequest):
    """Step 2 — Generate Unit Titles (uses model_main.gen_unit_titles)."""
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_unit_titles, info)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    return {"result": MOCK_SYLLABUS["unit_titles"], "source": "mock"}


@app.post("/api/syllabus/generate-unit")
async def syllabus_unit(req: GenerateSectionRequest):
    """Step 3 — Generate one unit's content (uses model_main.gen_unit)."""
    if req.unit_num is None or req.unit_title is None:
        raise HTTPException(status_code=400, detail="unit_num and unit_title required")
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_unit, info, req.unit_num, req.unit_title)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    roman = ["I", "II", "III", "IV", "V"]
    r = roman[req.unit_num - 1] if req.unit_num <= 5 else str(req.unit_num)
    mock = MOCK_SYLLABUS["unit"].replace("{roman}", r).replace("{title}", req.unit_title)
    return {"result": mock, "source": "mock"}


@app.post("/api/syllabus/generate-outcomes")
async def syllabus_outcomes(req: GenerateSectionRequest):
    """Step 4 — Generate Course Outcomes (uses model_main.gen_outcomes)."""
    if not req.context:
        raise HTTPException(status_code=400, detail="unit_titles context required")
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_outcomes, info, req.context)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    return {"result": MOCK_SYLLABUS["outcomes"], "source": "mock"}


@app.post("/api/syllabus/generate-textbooks")
async def syllabus_textbooks(req: GenerateSectionRequest):
    """Step 5 — Generate Textbooks (uses model_main.gen_textbooks)."""
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_textbooks, info)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    return {"result": MOCK_SYLLABUS["textbooks"], "source": "mock"}


@app.post("/api/syllabus/generate-refbooks")
async def syllabus_refbooks(req: GenerateSectionRequest):
    """Step 6 — Generate Reference Books (uses model_main.gen_ref_books)."""
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_ref_books, info)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    return {"result": MOCK_SYLLABUS["ref_books"], "source": "mock"}


@app.post("/api/syllabus/generate-youtube")
async def syllabus_youtube(req: GenerateSectionRequest):
    """Step 7 — Generate YouTube Resources (uses model_main.gen_youtube)."""
    info = _to_info(req)
    if MODEL_AVAILABLE:
        try:
            result = await _run_model_fn(model_main.gen_youtube, info)
            return {"result": result, "source": "ollama"}
        except ConnectionError:
            pass
    return {"result": MOCK_SYLLABUS["youtube"], "source": "mock"}


@app.post("/api/syllabus/export")
async def syllabus_export(req: ExportSyllabusRequest):
    """Step 8 — Export entire syllabus to .docx using model_main.save_docx."""
    if not MODEL_AVAILABLE:
        raise HTTPException(status_code=500, detail="Model module not loaded — cannot export")
    info = _to_info(
        GenerateSectionRequest(info=req.info)
    )
    try:
        file_path = await asyncio.to_thread(model_main.save_docx, info, req.sections)
        return {"file_path": file_path, "filename": os.path.basename(file_path)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Run ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
