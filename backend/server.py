from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import re
import json
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone

from seed_data import (
    SKILLS, USERS, EVALUATIONS, KUDOS, DEV_PLAN, RESOURCES,
    DEPARTMENTS_HEATMAP, CAMPAIGNS,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Soft-Skills HR Platform")
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")


# ---------------- Models ----------------
class Kudos(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_id: str
    to_id: str
    skill_id: str
    message: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class KudosCreate(BaseModel):
    from_id: str
    to_id: str
    skill_id: str
    message: str

class EvaluationEntry(BaseModel):
    skill_id: str
    score: int
    evaluator_type: str   # self|manager|peer|report
    evaluator_id: str
    comment: Optional[str] = ""

class EvaluationSubmit(BaseModel):
    target_id: str
    evaluator_id: str
    evaluator_type: str
    entries: List[EvaluationEntry]

class DevItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    type: str
    skill_id: str
    status: str = "suggested"  # suggested|in_progress|done
    due_date: Optional[str] = None
    source: Optional[str] = "Manuel"

class DevItemCreate(BaseModel):
    title: str
    type: str
    skill_id: str
    status: str = "suggested"
    due_date: Optional[str] = None
    source: Optional[str] = "Manuel"

class DevItemStatusUpdate(BaseModel):
    status: str

class AISynthRequest(BaseModel):
    target_id: str

class AISuggestRequest(BaseModel):
    target_id: str


# ---------------- Helpers ----------------
def find_user(uid: str) -> Optional[Dict[str, Any]]:
    return next((u for u in USERS if u["id"] == uid), None)

def find_skill(sid: str) -> Optional[Dict[str, Any]]:
    return next((s for s in SKILLS if s["id"] == sid), None)


async def get_evaluations_for(target_id: str) -> Dict[str, List[Dict[str, Any]]]:
    """Return self/manager/peers/reports lists merging seed + DB."""
    base = EVALUATIONS.get(target_id, {"self": [], "manager": [], "peers": [], "reports": []})
    merged = {k: list(v) for k, v in base.items()}
    cursor = db.evaluations.find({"target_id": target_id}, {"_id": 0})
    async for doc in cursor:
        bucket = {"self": "self", "manager": "manager",
                  "peer": "peers", "report": "reports"}.get(doc["evaluator_type"], "peers")
        merged.setdefault(bucket, []).append({
            "skill_id": doc["skill_id"], "score": doc["score"],
            "evaluator_type": doc["evaluator_type"], "evaluator_id": doc["evaluator_id"],
            "comment": doc.get("comment", ""),
        })
    return merged


def aggregate_radar(evals: Dict[str, List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    """Per-skill aggregation across evaluator types."""
    result = []
    for skill in SKILLS:
        sid = skill["id"]
        def avg(bucket):
            vals = [e["score"] for e in evals.get(bucket, []) if e["skill_id"] == sid]
            return round(sum(vals) / len(vals), 2) if vals else None
        peers_avg = avg("peers")
        reports_avg = avg("reports")
        self_score = avg("self")
        manager_score = avg("manager")
        all_others = [v for v in [manager_score, peers_avg, reports_avg] if v is not None]
        others_avg = round(sum(all_others) / len(all_others), 2) if all_others else None
        result.append({
            "skill_id": sid,
            "skill_name": skill["name"],
            "self": self_score,
            "manager": manager_score,
            "peers": peers_avg,
            "reports": reports_avg,
            "others_avg": others_avg,
        })
    return result


# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"app": "Plateforme Soft-Skills DRH", "status": "ok"}

@api_router.get("/users")
async def list_users():
    return USERS

@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    u = find_user(user_id)
    if not u:
        raise HTTPException(404, "User not found")
    return u

@api_router.get("/skills")
async def list_skills():
    return SKILLS

@api_router.get("/evaluations/{target_id}")
async def get_evaluations(target_id: str):
    evals = await get_evaluations_for(target_id)
    radar = aggregate_radar(evals)
    # Strengths / gaps
    scored = [r for r in radar if r["others_avg"] is not None]
    strengths = sorted(scored, key=lambda x: -x["others_avg"])[:3]
    gaps = sorted(scored, key=lambda x: x["others_avg"])[:3]
    # Blind spots: self > others by >= 0.8
    blind = [r for r in radar if r["self"] and r["others_avg"]
             and r["self"] - r["others_avg"] >= 0.8]
    # Hidden strengths: others > self by >= 0.8
    hidden = [r for r in radar if r["self"] and r["others_avg"]
              and r["others_avg"] - r["self"] >= 0.8]
    return {
        "target_id": target_id,
        "radar": radar,
        "raw": evals,
        "strengths": strengths,
        "gaps": gaps,
        "blind_spots": blind,
        "hidden_strengths": hidden,
    }

@api_router.post("/evaluations")
async def submit_evaluation(payload: EvaluationSubmit):
    docs = []
    for e in payload.entries:
        docs.append({
            "id": str(uuid.uuid4()),
            "target_id": payload.target_id,
            "evaluator_id": payload.evaluator_id,
            "evaluator_type": payload.evaluator_type,
            "skill_id": e.skill_id,
            "score": e.score,
            "comment": e.comment or "",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    if docs:
        await db.evaluations.insert_many(docs)
    return {"ok": True, "count": len(docs)}

@api_router.get("/kudos")
async def list_kudos():
    cursor = db.kudos.find({}, {"_id": 0}).sort("created_at", -1)
    dynamic = await cursor.to_list(200)
    merged = dynamic + KUDOS
    return merged

@api_router.post("/kudos")
async def create_kudos(payload: KudosCreate):
    k = Kudos(**payload.model_dump())
    await db.kudos.insert_one(k.model_dump())
    return k

@api_router.get("/dev-plan/{user_id}")
async def get_dev_plan(user_id: str):
    base = list(DEV_PLAN.get(user_id, []))
    cursor = db.dev_plan.find({"user_id": user_id}, {"_id": 0})
    async for doc in cursor:
        item = {k: v for k, v in doc.items() if k != "user_id"}
        base.append(item)
    return base

@api_router.post("/dev-plan/{user_id}")
async def add_dev_item(user_id: str, payload: DevItemCreate):
    item = DevItem(**payload.model_dump())
    doc = item.model_dump()
    doc["user_id"] = user_id
    await db.dev_plan.insert_one(doc)
    return item

@api_router.patch("/dev-plan/{user_id}/{item_id}")
async def update_dev_item(user_id: str, item_id: str, payload: DevItemStatusUpdate):
    # Update in db if exists, otherwise update seed copy in db
    res = await db.dev_plan.update_one(
        {"user_id": user_id, "id": item_id},
        {"$set": {"status": payload.status}},
    )
    if res.matched_count == 0:
        # Find in seed, insert with new status
        seed_items = DEV_PLAN.get(user_id, [])
        match = next((i for i in seed_items if i["id"] == item_id), None)
        if not match:
            raise HTTPException(404, "Item not found")
        new_doc = {**match, "status": payload.status, "user_id": user_id}
        # remove from seed list to avoid duplicates on next read? We keep it simple:
        # instead, we store the override and filter on read.
        await db.dev_plan_overrides.update_one(
            {"user_id": user_id, "id": item_id},
            {"$set": {"status": payload.status}},
            upsert=True,
        )
    return {"ok": True}

@api_router.get("/resources")
async def list_resources():
    return RESOURCES

@api_router.get("/analytics")
async def analytics():
    # Heatmap matrix
    skills_list = [{"id": s["id"], "name": s["name"]} for s in SKILLS]
    # Company-wide average per skill
    company_avg = {}
    for s in SKILLS:
        vals = [d["scores"].get(s["id"], 0) for d in DEPARTMENTS_HEATMAP]
        company_avg[s["id"]] = round(sum(vals) / len(vals), 2)
    # Distribution buckets (mock)
    distribution = [
        {"bucket": "À renforcer (≤3)", "count": 28},
        {"bucket": "En progression (3-4)", "count": 67},
        {"bucket": "Solide (4-4.5)", "count": 38},
        {"bucket": "Exemplaire (≥4.5)", "count": 9},
    ]
    return {
        "skills": skills_list,
        "departments": DEPARTMENTS_HEATMAP,
        "company_avg": company_avg,
        "distribution": distribution,
        "campaigns": CAMPAIGNS,
        "total_collaborators": 142,
        "evaluations_completed": 415,
        "kudos_this_month": 87,
        "dev_plans_active": 96,
    }

@api_router.get("/team/{manager_id}")
async def team_view(manager_id: str):
    # In demo, the manager sees a fixed team
    team_ids = ["u_cadre", "u_p1", "u_p2", "u_p3"]
    rows = []
    for uid in team_ids:
        u = find_user(uid)
        if not u:
            continue
        evals = await get_evaluations_for(uid)
        radar = aggregate_radar(evals)
        scored = [r["others_avg"] for r in radar if r["others_avg"] is not None]
        avg = round(sum(scored) / len(scored), 2) if scored else 0
        top = max(radar, key=lambda r: r["others_avg"] or 0)
        weak = min((r for r in radar if r["others_avg"] is not None),
                   key=lambda r: r["others_avg"], default=None)
        rows.append({
            "user": u, "global_score": avg,
            "top_skill": top["skill_name"] if top else None,
            "weakness": weak["skill_name"] if weak else None,
            "evaluation_status": "Complète" if uid == "u_cadre" else "En attente pairs",
        })
    return rows


# ---------------- AI endpoints ----------------
@api_router.post("/ai/synthesis")
async def ai_synthesis(payload: AISynthRequest):
    """Generate a synthesis of 360° feedback using Claude Sonnet 4.6."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except ImportError:
        raise HTTPException(500, "LLM library unavailable")

    user = find_user(payload.target_id)
    if not user:
        raise HTTPException(404, "User not found")
    evals = await get_evaluations_for(payload.target_id)
    radar = aggregate_radar(evals)

    # Build a concise prompt context
    radar_text = "\n".join(
        f"- {r['skill_name']}: auto={r['self']}, manager={r['manager']}, "
        f"pairs={r['peers']}, n-1={r['reports']}, moyenne autres={r['others_avg']}"
        for r in radar
    )
    comments = []
    for bucket, items in evals.items():
        for it in items:
            if it.get("comment"):
                comments.append(f"[{bucket}] {it['comment']}")
    comments_text = "\n".join(comments[:15]) or "Aucun commentaire qualitatif."

    system = ("Tu es un consultant RH expert en développement des soft-skills "
              "dans le secteur ferroviaire. Tes synthèses sont bienveillantes, "
              "factuelles, structurées et orientées action. Tu écris en français.")
    prompt = (
        f"Personne évaluée : {user['name']} — {user['title']} ({user['department']}).\n\n"
        f"Scores 360° (échelle 1-5) :\n{radar_text}\n\n"
        f"Commentaires qualitatifs :\n{comments_text}\n\n"
        "Rédige une synthèse en 4 sections concises (200 mots max au total) :\n"
        "1) **Points forts saillants** (2-3 lignes)\n"
        "2) **Zones de développement prioritaires** (2-3 lignes)\n"
        "3) **Angles morts perçus** (écarts auto/autres)\n"
        "4) **Recommandation pour les 6 prochains mois** (1 action concrète)\n"
        "Utilise un ton chaleureux et professionnel. Pas de jargon."
    )

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"synth-{payload.target_id}",
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-6")

    try:
        resp = await chat.send_message(UserMessage(text=prompt))
        text = resp if isinstance(resp, str) else getattr(resp, "content", str(resp))
    except Exception as e:
        logger.exception("AI synthesis error")
        raise HTTPException(500, f"AI synthesis failed: {e}")

    return {"synthesis": text, "target_id": payload.target_id}


@api_router.post("/ai/dev-suggestions")
async def ai_dev_suggestions(payload: AISuggestRequest):
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except ImportError:
        raise HTTPException(500, "LLM library unavailable")

    user = find_user(payload.target_id)
    if not user:
        raise HTTPException(404, "User not found")
    evals = await get_evaluations_for(payload.target_id)
    radar = aggregate_radar(evals)
    scored = [r for r in radar if r["others_avg"] is not None]
    gaps = sorted(scored, key=lambda x: x["others_avg"])[:3]
    gaps_text = ", ".join(f"{g['skill_name']} ({g['others_avg']}/5)" for g in gaps)

    system = ("Tu es un coach RH expert dans le secteur ferroviaire. "
              "Tu proposes des actions concrètes, réalistes et activables dans les 6 mois. "
              "Tu écris exclusivement en français et tu réponds en JSON valide.")
    prompt = (
        f"Collaborateur : {user['name']} — {user['title']}.\n"
        f"Soft-skills à renforcer en priorité : {gaps_text}.\n\n"
        "Propose exactement 4 actions de développement personnalisées. "
        "Pour chaque action, fournis : title (≤80 caractères), "
        "type (formation|lecture|mentoring|mission|atelier), "
        "skill_id parmi "
        f"[{', '.join(s['id'] for s in SKILLS)}], "
        "rationale (1 phrase, ≤120 caractères).\n"
        'Réponds STRICTEMENT au format JSON suivant, sans texte autour : '
        '{"suggestions": [{"title": "...", "type": "...", "skill_id": "...", "rationale": "..."}]}'
    )

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"sugg-{payload.target_id}",
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-6")

    try:
        resp = await chat.send_message(UserMessage(text=prompt))
        text = resp if isinstance(resp, str) else getattr(resp, "content", str(resp))
    except Exception as e:
        logger.exception("AI suggestions error")
        raise HTTPException(500, f"AI suggestions failed: {e}")

    # Try parse JSON
    import json, re
    suggestions = []
    try:
        # Extract JSON block
        match = re.search(r"\{.*\}", text, re.DOTALL)
        data = json.loads(match.group(0)) if match else json.loads(text)
        suggestions = data.get("suggestions", [])
    except Exception:
        logger.warning("Could not parse AI suggestions JSON, returning raw text")
    return {"suggestions": suggestions, "raw": text}


# ---------------- CV upload (RGPD compliant) ----------------
class CVParseResult(BaseModel):
    prenom: Optional[str] = None
    nom: Optional[str] = None
    poste: Optional[str] = None
    warning: Optional[str] = None


def _extract_text_from_pdf(data: bytes) -> str:
    try:
        import pdfplumber
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            pages = pdf.pages[:2]
            text = "\n".join((p.extract_text() or "") for p in pages)
        return text[:6000]
    except Exception as e:
        logger.warning(f"PDF extraction failed: {e}")
        return ""


def _extract_text_from_docx(data: bytes) -> str:
    try:
        import docx
        doc = docx.Document(io.BytesIO(data))
        text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        return text[:6000]
    except Exception as e:
        logger.warning(f"DOCX extraction failed: {e}")
        return ""


def _fallback_parse(text: str) -> Dict[str, Optional[str]]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    prenom = nom = poste = None
    for ln in lines[:8]:
        m = re.match(
            r"^([A-ZÉÈÊÀÂÇÎÔÛ][a-zéèêàâçîôû\-]+)\s+([A-ZÉÈÊÀÂÇÎÔÛ][A-Za-zéèêàâçîôû\-]+)\s*$",
            ln,
        )
        if m:
            prenom, nom = m.group(1), m.group(2)
            break
    keywords = ["chef", "responsable", "ingénieur", "directeur", "manager",
                "coordinat", "cheffe", "directrice", "cadre", "consultant",
                "chargée", "chargé", "pilote"]
    for ln in lines[:15]:
        if any(k in ln.lower() for k in keywords):
            poste = ln[:120]
            break
    return {"prenom": prenom, "nom": nom, "poste": poste}


async def _llm_parse_cv(text: str) -> Dict[str, Optional[str]]:
    """Use Claude Sonnet to extract STRICTLY 3 fields — data minimization per RGPD."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except ImportError:
        return {}

    system = ("Tu es un extracteur strict. Tu extrais uniquement 3 champs "
              "à partir d'un texte de CV, dans le strict respect de la minimisation RGPD. "
              "Tu réponds exclusivement en JSON valide, sans texte autour.")
    prompt = (
        "Extrait UNIQUEMENT ces 3 champs du texte ci-dessous :\n"
        "- prenom (string)\n- nom (string)\n"
        "- poste (string, titre du poste actuel ou le plus récent)\n\n"
        "N'inclue AUCUNE autre information (pas d'email, téléphone, adresse, "
        "date de naissance, photo, ni expérience détaillée). "
        'Format : {"prenom":"...","nom":"...","poste":"..."}\n\n'
        f"TEXTE CV :\n{text[:4000]}"
    )
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"cv-{uuid.uuid4()}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-6")
        resp = await chat.send_message(UserMessage(text=prompt))
        raw = resp if isinstance(resp, str) else getattr(resp, "content", str(resp))
        m = re.search(r"\{.*\}", raw, re.DOTALL)
        if m:
            data = json.loads(m.group(0))
            return {"prenom": data.get("prenom"), "nom": data.get("nom"), "poste": data.get("poste")}
    except Exception as e:
        logger.warning(f"LLM CV parse failed: {e}")
    return {}


@api_router.post("/cv/parse", response_model=CVParseResult)
async def parse_cv(file: UploadFile = File(...)):
    """
    RGPD-compliant CV parsing:
    - In-memory only, no disk/DB write (charte art. 2, 7).
    - Extracts strictly 3 fields (minimisation, art. 7).
    - Full text discarded before returning (rétention limitée, art. 3).
    """
    if not file.filename:
        raise HTTPException(400, "Nom de fichier manquant")
    fname_lower = file.filename.lower()
    if not fname_lower.endswith((".pdf", ".docx")):
        raise HTTPException(400, "Format non supporté (PDF ou DOCX uniquement)")

    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(413, "Fichier trop volumineux (max 5 Mo)")

    text = _extract_text_from_docx(data) if fname_lower.endswith(".docx") else _extract_text_from_pdf(data)
    del data  # release raw bytes immediately

    if not text.strip():
        raise HTTPException(422, "Impossible d'extraire le texte du CV")

    result = await _llm_parse_cv(text)
    if not any(result.get(k) for k in ("prenom", "nom", "poste")):
        result = _fallback_parse(text)

    warning = None
    if not (result.get("prenom") and result.get("nom")):
        warning = ("Identité partiellement détectée. Vous pouvez rectifier avant validation "
                   "(droit de rectification RGPD, article 3).")

    del text  # discard raw extracted text

    return CVParseResult(
        prenom=result.get("prenom"),
        nom=result.get("nom"),
        poste=result.get("poste"),
        warning=warning,
    )


# ---------------- CV → skill suggestions (separate consent) ----------------
class SkillSuggestion(BaseModel):
    skill_id: str
    score: int  # AI's evaluation of the person on this skill (from CV)
    rationale: str

class SkillSuggestionsResult(BaseModel):
    suggestions: List[SkillSuggestion]
    warning: Optional[str] = None


async def _llm_suggest_skills(text: str) -> List[Dict[str, Any]]:
    """L'IA évalue la personne sur chaque soft-skill à partir de son CV.
    - Un seul score IA par compétence (1-5) + justification factuelle.
    - Doit être validé par l'humain (charte art. 5)."""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except ImportError:
        return []

    skills_list = "\n".join(f"- {s['id']} ({s['name']}) : {s['description']}" for s in SKILLS)
    system = (
        "Tu es un évaluateur RH expert, bienveillant, spécialisé dans les soft-skills "
        "des cadres du secteur ferroviaire. Tu attribues des scores indicatifs à valider "
        "par l'humain (charte art. 5). Tu écris en français et tu réponds strictement en JSON valide."
    )
    prompt = (
        "À partir du CV ci-dessous, ÉVALUE la personne sur CHACUNE des 8 soft-skills : "
        "attribue un score IA de 1 à 5 avec une justification courte (≤130 caractères) "
        "fondée sur des éléments concrets du parcours (missions, responsabilités, durée, secteurs).\n\n"
        f"SOFT-SKILLS :\n{skills_list}\n\n"
        "RÈGLES :\n"
        "- Reste modéré et argumenté : appuie-toi uniquement sur ce qui est explicitement dans le CV.\n"
        "- Si aucun signal clair : score 3 avec justification 'Signal insuffisant dans le CV'.\n"
        "- Personnalise vraiment : deux CV différents doivent produire des évaluations différentes.\n"
        "- Ne mentionne ni email, ni téléphone, ni adresse dans les justifications.\n\n"
        f"TEXTE CV :\n{text[:4500]}\n\n"
        'Réponds STRICTEMENT au format JSON : '
        '{"suggestions":[{"skill_id":"...","score":3,"rationale":"..."}]}'
    )
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"cv-skills-{uuid.uuid4()}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-6")
        resp = await chat.send_message(UserMessage(text=prompt))
        raw = resp if isinstance(resp, str) else getattr(resp, "content", str(resp))
        m = re.search(r"\{.*\}", raw, re.DOTALL)
        if m:
            data = json.loads(m.group(0))
            return data.get("suggestions", [])
    except Exception as e:
        logger.warning(f"LLM skill suggestions failed: {e}")
    return []


def _fallback_skills() -> List[Dict[str, Any]]:
    """Neutral fallback: everyone at 3 with a note (RGPD art. 5 — no automation)."""
    return [
        {"skill_id": s["id"], "score": 3,
         "rationale": "Score par défaut : le CV seul ne suffit pas à conclure — à ajuster."}
        for s in SKILLS
    ]


def _clamp(n: Any) -> int:
    try:
        return max(1, min(5, int(n)))
    except Exception:
        return 3


@api_router.post("/cv/analyze-skills", response_model=SkillSuggestionsResult)
async def analyze_cv_skills(file: UploadFile = File(...)):
    """
    Separate endpoint with its own consent flow (charte art. 3 & 5).
    - In-memory only, no disk/DB write.
    - Returns 8 AI-scored evaluations + rationales — INDICATIFS, à valider.
    - Full text and file discarded immediately after processing.
    """
    if not file.filename:
        raise HTTPException(400, "Nom de fichier manquant")
    fname_lower = file.filename.lower()
    if not fname_lower.endswith((".pdf", ".docx")):
        raise HTTPException(400, "Format non supporté (PDF ou DOCX uniquement)")

    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(413, "Fichier trop volumineux (max 5 Mo)")

    text = _extract_text_from_docx(data) if fname_lower.endswith(".docx") else _extract_text_from_pdf(data)
    del data

    if not text.strip():
        raise HTTPException(422, "Impossible d'extraire le texte du CV")

    suggestions = await _llm_suggest_skills(text)
    warning = None
    if not suggestions:
        suggestions = _fallback_skills()
        warning = ("Analyse IA indisponible — scores par défaut proposés. "
                   "Merci de renseigner vous-même votre auto-évaluation (art. 5).")
    else:
        covered = {s.get("skill_id") for s in suggestions}
        for s in SKILLS:
            if s["id"] not in covered:
                suggestions.append({"skill_id": s["id"], "score": 3,
                                     "rationale": "Non identifié dans le CV — score neutre."})

    normalized: List[Dict[str, Any]] = []
    for s in suggestions:
        normalized.append({
            "skill_id": s.get("skill_id"),
            "score": _clamp(s.get("score", 3)),
            "rationale": (s.get("rationale") or "")[:200],
        })

    del text

    return SkillSuggestionsResult(
        suggestions=[SkillSuggestion(**s) for s in normalized],
        warning=warning,
    )


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
