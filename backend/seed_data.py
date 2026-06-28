"""Seed data for the soft-skills evaluation platform."""
from datetime import datetime, timezone, timedelta
import uuid

# Soft-skills referential
SKILLS = [
    {"id": "communication", "name": "Communication", "icon": "MessageCircle",
     "description": "Exprimer ses idées clairement et écouter activement."},
    {"id": "leadership", "name": "Leadership", "icon": "Compass",
     "description": "Inspirer, mobiliser et donner du sens à l'équipe."},
    {"id": "intelligence_emotionnelle", "name": "Intelligence émotionnelle", "icon": "Heart",
     "description": "Reconnaître et gérer ses émotions et celles des autres."},
    {"id": "gestion_conflits", "name": "Gestion des conflits", "icon": "Handshake",
     "description": "Désamorcer les tensions et trouver des compromis."},
    {"id": "adaptabilite", "name": "Adaptabilité", "icon": "Shuffle",
     "description": "Faire face au changement avec souplesse."},
    {"id": "esprit_critique", "name": "Esprit critique", "icon": "Lightbulb",
     "description": "Analyser objectivement et prendre des décisions éclairées."},
    {"id": "collaboration", "name": "Collaboration", "icon": "Users",
     "description": "Travailler efficacement en équipe transverse."},
    {"id": "vision_strategique", "name": "Vision stratégique", "icon": "Target",
     "description": "Penser long terme et anticiper les enjeux."},
]

USERS = [
    {"id": "u_rh", "name": "Camille Marchand", "role": "RH",
     "title": "Directrice du Développement RH", "department": "DRH",
     "avatar_color": "#2C4C3B", "initials": "CM"},
    {"id": "u_manager", "name": "Thomas Berger", "role": "Manager",
     "title": "Responsable Exploitation Réseau Sud", "department": "Exploitation",
     "avatar_color": "#5B7B7A", "initials": "TB"},
    {"id": "u_cadre", "name": "Léa Dubois", "role": "Cadre",
     "title": "Cheffe de Projet Modernisation Voie", "department": "Infrastructure",
     "avatar_color": "#C86F53", "initials": "LD"},
    {"id": "u_p1", "name": "Antoine Roux", "role": "Cadre",
     "title": "Responsable Sécurité Circulation", "department": "Sécurité",
     "avatar_color": "#DDA77B", "initials": "AR"},
    {"id": "u_p2", "name": "Sophie Lemaire", "role": "Cadre",
     "title": "Coordinatrice Régulation Trafic", "department": "Exploitation",
     "avatar_color": "#4A6B53", "initials": "SL"},
    {"id": "u_p3", "name": "Karim Benali", "role": "Cadre",
     "title": "Ingénieur Matériel Roulant", "department": "Maintenance",
     "avatar_color": "#5B7B7A", "initials": "KB"},
]

# Evaluations: for Léa (u_cadre) — full 360°
def _ev(skill, score, evaluator_type, evaluator_id, comment=""):
    return {"skill_id": skill, "score": score, "evaluator_type": evaluator_type,
            "evaluator_id": evaluator_id, "comment": comment}

EVALUATIONS = {
    "u_cadre": {
        "self": [
            _ev("communication", 4, "self", "u_cadre", "J'essaie d'être pédagogue avec mes équipes."),
            _ev("leadership", 3, "self", "u_cadre", "Je progresse mais reste en retrait sur les sujets transverses."),
            _ev("intelligence_emotionnelle", 4, "self", "u_cadre"),
            _ev("gestion_conflits", 3, "self", "u_cadre", "Difficile sur les arbitrages techniques."),
            _ev("adaptabilite", 5, "self", "u_cadre"),
            _ev("esprit_critique", 4, "self", "u_cadre"),
            _ev("collaboration", 5, "self", "u_cadre"),
            _ev("vision_strategique", 3, "self", "u_cadre"),
        ],
        "manager": [
            _ev("communication", 5, "manager", "u_manager", "Excellente clarté en comité projet."),
            _ev("leadership", 4, "manager", "u_manager", "Gagne en aisance, à confirmer sur les sujets sensibles."),
            _ev("intelligence_emotionnelle", 5, "manager", "u_manager"),
            _ev("gestion_conflits", 3, "manager", "u_manager", "Tend à éviter la confrontation directe."),
            _ev("adaptabilite", 5, "manager", "u_manager"),
            _ev("esprit_critique", 4, "manager", "u_manager"),
            _ev("collaboration", 5, "manager", "u_manager"),
            _ev("vision_strategique", 3, "manager", "u_manager", "À développer dans la perspective d'un poste de chef de pôle."),
        ],
        "peers": [
            _ev("communication", 4, "peer", "u_p1", "Réunions toujours bien cadrées."),
            _ev("leadership", 3, "peer", "u_p2"),
            _ev("intelligence_emotionnelle", 5, "peer", "u_p1", "Très à l'écoute lors des moments difficiles."),
            _ev("gestion_conflits", 4, "peer", "u_p2", "Médiation efficace sur le chantier de Pau."),
            _ev("adaptabilite", 4, "peer", "u_p1"),
            _ev("esprit_critique", 4, "peer", "u_p2"),
            _ev("collaboration", 5, "peer", "u_p1", "Toujours partante pour aider, même hors périmètre."),
            _ev("vision_strategique", 3, "peer", "u_p2"),
        ],
        "reports": [
            _ev("communication", 5, "report", "u_p3", "Donne du sens à chaque décision."),
            _ev("leadership", 4, "report", "u_p3"),
            _ev("intelligence_emotionnelle", 5, "report", "u_p3", "Manager humaine et juste."),
            _ev("gestion_conflits", 3, "report", "u_p3"),
            _ev("adaptabilite", 5, "report", "u_p3"),
            _ev("esprit_critique", 4, "report", "u_p3"),
            _ev("collaboration", 5, "report", "u_p3"),
            _ev("vision_strategique", 4, "report", "u_p3"),
        ],
    }
}

KUDOS = [
    {"id": str(uuid.uuid4()), "from_id": "u_manager", "to_id": "u_cadre",
     "skill_id": "leadership", "message": "Bravo Léa pour la conduite du COPIL modernisation, posture impeccable.",
     "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()},
    {"id": str(uuid.uuid4()), "from_id": "u_p1", "to_id": "u_cadre",
     "skill_id": "collaboration", "message": "Merci d'avoir aidé l'équipe sécurité sur le rapport d'incident — esprit d'équipe !",
     "created_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()},
    {"id": str(uuid.uuid4()), "from_id": "u_cadre", "to_id": "u_p2",
     "skill_id": "gestion_conflits", "message": "Ta médiation lors de la grève de mai a été remarquable, Sophie.",
     "created_at": (datetime.now(timezone.utc) - timedelta(days=8)).isoformat()},
    {"id": str(uuid.uuid4()), "from_id": "u_p3", "to_id": "u_p1",
     "skill_id": "esprit_critique", "message": "Ton analyse de l'incident voie m'a évité une grosse erreur.",
     "created_at": (datetime.now(timezone.utc) - timedelta(days=11)).isoformat()},
    {"id": str(uuid.uuid4()), "from_id": "u_manager", "to_id": "u_p2",
     "skill_id": "adaptabilite", "message": "Réorganisation du planning en 2h chrono — chapeau Sophie.",
     "created_at": (datetime.now(timezone.utc) - timedelta(days=14)).isoformat()},
]

DEV_PLAN = {
    "u_cadre": [
        {"id": str(uuid.uuid4()), "title": "Formation 'Posture de leader-coach'",
         "type": "formation", "skill_id": "leadership", "status": "in_progress",
         "due_date": "2026-04-30", "source": "Catalogue interne"},
        {"id": str(uuid.uuid4()), "title": "Co-développement avec 5 pairs (5 séances)",
         "type": "mentoring", "skill_id": "gestion_conflits", "status": "suggested",
         "due_date": "2026-06-30", "source": "Suggestion IA"},
        {"id": str(uuid.uuid4()), "title": "Lecture : 'Conversations Cruciales' (K. Patterson)",
         "type": "lecture", "skill_id": "gestion_conflits", "status": "suggested",
         "due_date": "2026-03-15", "source": "Suggestion IA"},
        {"id": str(uuid.uuid4()), "title": "Atelier 'Vision et stratégie ferroviaire 2030'",
         "type": "formation", "skill_id": "vision_strategique", "status": "suggested",
         "due_date": "2026-05-15", "source": "Suggestion IA"},
        {"id": str(uuid.uuid4()), "title": "Mission transverse : pilote du chantier RER-Sud",
         "type": "mission", "skill_id": "vision_strategique", "status": "done",
         "due_date": "2025-12-01", "source": "Manager"},
    ]
}

RESOURCES = [
    {"id": "r1", "title": "Le manager-coach : guide pratique", "type": "Article",
     "duration": "12 min", "skill_id": "leadership",
     "url": "#", "description": "Posture, questions puissantes, feedback constructif."},
    {"id": "r2", "title": "Conversations Cruciales (Patterson)", "type": "Livre",
     "duration": "6h", "skill_id": "gestion_conflits",
     "url": "#", "description": "Méthode pour les échanges à fort enjeu."},
    {"id": "r3", "title": "Communication non-violente — fondamentaux", "type": "MOOC",
     "duration": "4h", "skill_id": "communication",
     "url": "#", "description": "Marshall Rosenberg appliqué au monde pro."},
    {"id": "r4", "title": "Penser comme un stratège ferroviaire", "type": "Webinaire",
     "duration": "1h", "skill_id": "vision_strategique",
     "url": "#", "description": "Vision long-terme appliquée au transport régional."},
    {"id": "r5", "title": "L'intelligence émotionnelle au travail (Goleman)", "type": "Livre",
     "duration": "5h", "skill_id": "intelligence_emotionnelle",
     "url": "#", "description": "Référence absolue sur le sujet."},
    {"id": "r6", "title": "Agilité et adaptabilité en environnement complexe", "type": "Atelier",
     "duration": "2h", "skill_id": "adaptabilite",
     "url": "#", "description": "Outils pour rester agile face aux aléas opérationnels."},
]

# Aggregated team data for HR analytics
DEPARTMENTS_HEATMAP = [
    {"department": "DRH", "scores": {"communication": 4.5, "leadership": 4.2, "intelligence_emotionnelle": 4.6,
                                       "gestion_conflits": 4.0, "adaptabilite": 3.8, "esprit_critique": 4.1,
                                       "collaboration": 4.4, "vision_strategique": 3.9}},
    {"department": "Exploitation", "scores": {"communication": 3.9, "leadership": 4.1, "intelligence_emotionnelle": 3.5,
                                                "gestion_conflits": 3.7, "adaptabilite": 4.6, "esprit_critique": 4.0,
                                                "collaboration": 4.2, "vision_strategique": 3.4}},
    {"department": "Infrastructure", "scores": {"communication": 4.1, "leadership": 3.6, "intelligence_emotionnelle": 4.2,
                                                  "gestion_conflits": 3.3, "adaptabilite": 4.4, "esprit_critique": 4.3,
                                                  "collaboration": 4.5, "vision_strategique": 3.5}},
    {"department": "Sécurité", "scores": {"communication": 4.0, "leadership": 4.3, "intelligence_emotionnelle": 3.8,
                                            "gestion_conflits": 4.5, "adaptabilite": 3.9, "esprit_critique": 4.7,
                                            "collaboration": 4.1, "vision_strategique": 4.0}},
    {"department": "Maintenance", "scores": {"communication": 3.6, "leadership": 3.4, "intelligence_emotionnelle": 3.7,
                                               "gestion_conflits": 3.6, "adaptabilite": 4.1, "esprit_critique": 4.2,
                                               "collaboration": 4.3, "vision_strategique": 3.3}},
]

CAMPAIGNS = [
    {"id": "c1", "title": "Campagne 360° — Cadres T1 2026", "status": "En cours",
     "start": "2026-01-15", "end": "2026-03-30",
     "progress": 67, "participants": 142, "completed": 95},
    {"id": "c2", "title": "Auto-évaluation annuelle cadres supérieurs", "status": "Planifiée",
     "start": "2026-04-01", "end": "2026-05-15",
     "progress": 0, "participants": 38, "completed": 0},
    {"id": "c3", "title": "Pulse Soft-Skills Exploitation", "status": "Clôturée",
     "start": "2025-10-01", "end": "2025-11-30",
     "progress": 100, "participants": 86, "completed": 86},
]
