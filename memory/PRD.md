# SoftRail — Plateforme Soft-Skills DRH (Transport Ferroviaire Régional)

## Problem Statement
> Comment, dans un contexte de transformation digitale de la fonction RH, concevoir et déployer au sein de la DRH d'une entreprise de transport ferroviaire régionale un dispositif plus fluide, plus interactif et plus homogène d'évaluation et de valorisation des soft-skills des salariés cadres et cadres supérieurs ?

## User Personas
- **Cadre** (Léa Dubois) : auto-évalue, consulte son radar 360°, suit son plan de développement, donne/reçoit des kudos.
- **Manager** (Thomas Berger) : visualise son équipe, évalue ses N-1, lance des évaluations.
- **DRH** (Camille Marchand) : pilote la cartographie globale, suit les campagnes, mesure les KPIs.

## Architecture
- **Backend** : FastAPI + MongoDB (Motor) + seed data Python. Endpoints `/api/*`. Intégration IA Claude Sonnet 4.6 via `emergentintegrations` + EMERGENT_LLM_KEY.
- **Frontend** : React 19 + Tailwind + Shadcn UI + Recharts + Sonner. RoleContext pour le mode démo. Palette sage/forest green + terracotta, typo Manrope/IBM Plex Sans.

## Implemented (Feb 2026)
- **Mode démo multi-rôles** (RH / Manager / Cadre) avec switcher dans le header
- **Profil collaborateur** : radar 360° (auto vs. autres), points forts, axes prioritaires, angles morts, forces cachées
- **Évaluation 360°** : auto / manager / pairs / N-1 — questionnaire 8 soft-skills avec échelle 1–5 + commentaires
- **Plan de développement individuel** : Kanban (Suggestions / En cours / Terminé) avec génération IA
- **Reconnaissance entre pairs** (kudos) — feed + formulaire
- **Dashboard DRH** : heatmap par direction, KPIs, distribution, campagnes
- **Vue manager d'équipe** : tableau synthétique avec scores et statuts d'évaluation
- **Bibliothèque de ressources** filtrable par compétence
- **IA Claude Sonnet 4.6** : synthèse personnalisée + suggestions de plan de développement

## Backlog (prioritized)
- **P0** : Budget IA — Topup nécessaire (EMERGENT_LLM_KEY actuellement épuisé, bloque /api/ai/*)
- **P1** : Auth réelle (JWT ou SSO) avec rôles persistants en base
- **P1** : Notifications email/Teams en fin de campagne
- **P2** : Export PDF du compte-rendu 360°
- **P2** : Workflow de validation managériale du plan de développement
- **P2** : Sondages pulse mensuels micro-engagement
- **P3** : Module mentoring (matching mentor/mentoré sur compétences)

## Test Status (iteration_1)
- Backend non-IA : 8/8 endpoints ✅
- Frontend UI : 100% des data-testid présents, navigation fonctionnelle ✅
- IA : 0/2 ❌ (budget EMERGENT_LLM_KEY épuisé, à recharger via Profile → Universal Key)
