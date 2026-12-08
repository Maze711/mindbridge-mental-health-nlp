import json
import os
import re
from pathlib import Path
from typing import Dict, List, Optional

import httpx
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")
OLLAMA_TIMEOUT = float(os.getenv("OLLAMA_TIMEOUT", "8"))

with open(DATA_DIR / "mental_health_qa.json", encoding="utf-8") as dataset_file:
    QA_ENTRIES = json.load(dataset_file)

with open(DATA_DIR / "crisis_hotlines.json", encoding="utf-8") as hotline_file:
    HOTLINE_DATA = json.load(hotline_file)

HOTLINES = HOTLINE_DATA.get("hotlines", [])
EMERGENCY = HOTLINE_DATA.get("emergency")

vader = SentimentIntensityAnalyzer()

DOCUMENTS = [
    " ".join([entry["question"]] + entry.get("examples", [])) for entry in QA_ENTRIES
]
vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
DOC_MATRIX = vectorizer.fit_transform(DOCUMENTS)


def normalize(text: str) -> str:
    text = text.lower()
    text = text.replace("\u2019", "'").replace("`", "'")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


CRISIS_PATTERNS = [
    r"\bkill myself\b",
    r"\bkill my self\b",
    r"\bend my life\b",
    r"\bwant to die\b",
    r"\bwanna die\b",
    r"\bdon'?t want to (live|be alive)\b",
    r"\bno reason to live\b",
    r"\bbetter off dead\b",
    r"\bcommit suicide\b",
    r"\bsuicid(e|al)\b",
    r"\bself[- ]?harm\b",
    r"\bhurt myself\b",
    r"\bcut myself\b",
    r"\bhang myself\b",
    r"\bhanging myself\b",
    r"\boverdos(e|ing)\b",
    r"\bpapatayin ko( ang)? sarili\b",
    r"\bmagpapakamatay\b",
    r"\bgusto ko nang mamatay\b",
    r"\bgusto ko mamatay\b",
    r"\bayaw ko nang mabuhay\b",
    r"\bmamatay na lang ako\b",
    r"\bwala nang saysay ang buhay\b",
]

CRISIS_REGEX = re.compile("|".join(CRISIS_PATTERNS))

DISTRESS_TERMS = [
    "hopeless",
    "worthless",
    "can't take",
    "cannot take",
    "exhausted",
    "burnout",
    "panic",
    "anxiety",
    "anxious",
    "depressed",
    "lonely",
    "overwhelmed",
    "can't sleep",
    "hindi ko na kaya",
    "pagod na pagod",
    "nababalisa",
    "malungkot",
    "naiistress",
    "walang makausap",
]

TAGLISH_LEXICON = {
    "pagod na pagod": -1.2,
    "hindi ko na kaya": -1.4,
    "nababalisa": -0.9,
    "malungkot": -0.8,
    "naiistress": -0.8,
    "kinakabahan": -0.6,
    "takot": -0.5,
    "problema": -0.6,
    "puyat": -0.4,
    "hirap": -0.6,
    "nahihirapan": -0.7,
    "pagod": -0.5,
    "masaya": 0.8,
    "salamat": 0.5,
    "mabuti": 0.4,
    "pag-asa": 0.5,
}

GENERIC_RESPONSE = (
    "Thank you for sharing that with me. I'm here to listen. "
    "Could you tell me a little more about how you've been feeling?"
)

CRISIS_REPLY = (
    "I'm really glad you told me this, and I want to take it seriously. "
    "I'm an AI wellness companion, not a crisis counselor, so please reach out "
    "to a crisis hotline or local emergency services right away if you are in danger. "
    "You deserve support from a real person who can help keep you safe. "
    "The hotlines listed with this message are available now."
)


class HistoryItem(BaseModel):
    role: str = "user"
    content: str = ""


class AnalyzeRequest(BaseModel):
    message: str = Field(min_length=1)
    history: List[HistoryItem] = Field(default_factory=list)


class Hotline(BaseModel):
    name: str
    number: str
    tel: str
    description: Optional[str] = None


class AnalyzeResponse(BaseModel):
    reply: str
    sentiment: str
    intent: str
    distressScore: float
    isCrisis: bool
    hotlines: List[Hotline] = Field(default_factory=list)


def detect_crisis(message: str) -> bool:
    return bool(CRISIS_REGEX.search(message))


def taglish_score(message: str) -> float:
    score = 0.0
    for phrase, weight in TAGLISH_LEXICON.items():
        if phrase in message:
            score += weight
    return max(-2.0, min(2.0, score))


def sentiment_scores(message: str) -> Dict[str, float]:
    vader_compound = vader.polarity_scores(message)["compound"]
    compound = max(-1.0, min(1.0, vader_compound + 0.3 * taglish_score(message)))
    return {"vader": vader_compound, "compound": compound}


def match_entries(message: str, top_k: int = 1) -> List[Dict]:
    vector = vectorizer.transform([message])
    similarities = cosine_similarity(vector, DOC_MATRIX)[0]
    ranked = similarities.argsort()[::-1][:top_k]
    return [
        {"entry": QA_ENTRIES[index], "similarity": float(similarities[index])}
        for index in ranked
    ]


def compute_distress(message: str, compound: float, is_crisis: bool) -> float:
    score = 0.5 - 0.5 * compound
    hits = sum(1 for term in DISTRESS_TERMS if term in message)
    score += min(0.3, 0.08 * hits)
    if is_crisis:
        score = max(score, 0.95)
    return round(max(0.0, min(1.0, score)), 2)


def sentiment_label(compound: float, distress: float) -> str:
    if distress >= 0.7:
        return "distressed"
    if compound >= 0.35:
        return "positive"
    if compound <= -0.35:
        return "negative"
    return "neutral"


async def ollama_available() -> bool:
    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            return response.status_code == 200
    except httpx.HTTPError:
        return False


async def generate_with_ollama(
    message: str, context: str, history: List[Dict]
) -> Optional[str]:
    system_prompt = (
        "You are MindBridge, a supportive non-clinical wellness companion for a "
        "mental health support web app. Be warm, brief (2-4 sentences), and practical. "
        "Never diagnose, prescribe, or claim to be a therapist, and do not give medical "
        "advice. If the user mentions self-harm or suicide, gently encourage contacting "
        "a crisis hotline or emergency services immediately."
    )
    history_text = "\n".join(
        f"{item['role']}: {item['content']}" for item in history[-6:]
    )
    prompt = (
        f"Conversation so far:\n{history_text}\n\n"
        f"User: {message}\n\n"
        f"Relevant wellness context you may use: {context}\n\n"
        "Reply as MindBridge:"
    )

    try:
        async with httpx.AsyncClient(timeout=OLLAMA_TIMEOUT) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "system": system_prompt,
                    "stream": False,
                },
            )
            response.raise_for_status()
            reply = (response.json().get("response") or "").strip()
            return reply or None
    except (httpx.HTTPError, ValueError):
        return None


app = FastAPI(title="MindBridge NLP Engine", version="0.1.0")


@app.get("/health")
async def health() -> Dict:
    return {
        "status": "ok",
        "service": "mindbridge-nlp",
        "version": "0.1.0",
        "datasetEntries": len(QA_ENTRIES),
        "ollama": "up" if await ollama_available() else "down",
    }


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(payload: AnalyzeRequest) -> AnalyzeResponse:
    message = normalize(payload.message)
    history = [item.model_dump() for item in payload.history]

    is_crisis = detect_crisis(message)
    compound = sentiment_scores(message)["compound"]
    distress = compute_distress(message, compound, is_crisis)
    sentiment = sentiment_label(compound, distress)

    matches = match_entries(message, top_k=1)
    best = matches[0] if matches else None

    if is_crisis:
        intent = "crisis"
        hotlines = [Hotline(**hotline) for hotline in HOTLINES]
        if EMERGENCY:
            hotlines.append(
                Hotline(
                    name=EMERGENCY.get("name", "Emergency"),
                    number=EMERGENCY.get("number", "911"),
                    tel=EMERGENCY.get("tel", "911"),
                    description=EMERGENCY.get("description"),
                )
            )
        return AnalyzeResponse(
            reply=CRISIS_REPLY,
            sentiment=sentiment,
            intent=intent,
            distressScore=distress,
            isCrisis=True,
            hotlines=hotlines,
        )

    if best and best["similarity"] >= 0.05:
        intent = best["entry"]["intent"]
        context = best["entry"]["response"]
    else:
        intent = "seeking_support"
        context = ""

    if intent == "psychoeducation":
        sentiment = "neutral"
        distress = min(distress, 0.35)

    reply = None
    if await ollama_available():
        reply = await generate_with_ollama(message, context, history)

    if not reply:
        reply = context or GENERIC_RESPONSE

    return AnalyzeResponse(
        reply=reply,
        sentiment=sentiment,
        intent=intent,
        distressScore=distress,
        isCrisis=False,
        hotlines=[],
    )
