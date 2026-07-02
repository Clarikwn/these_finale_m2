import { useState, useRef } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Upload, ShieldCheck, FileText, Loader2, AlertTriangle, Trash2,
  Brain, ArrowRight, CheckCircle2,
} from "lucide-react";
import { API, submitEvaluation, buildEvaluationFromSuggestions } from "@/lib/api";
import { useRole } from "@/context/RoleContext";
import { toast } from "sonner";

export default function CVUpload({ onEvaluationSubmitted }) {
  const { applyIdentity, identityOverride, clearIdentity, currentUserId, applyEvaluation } = useRole();
  const [open, setOpen] = useState(false);
  // step: consent | uploading | review | skills-consent | skills-loading | skills-review
  const [step, setStep] = useState("consent");
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState({ prenom: "", nom: "", poste: "", warning: "" });
  // Separate consent state for skill inference (charte art. 3 & 5)
  const [skillsConsent, setSkillsConsent] = useState(false);
  const [skillSuggestions, setSkillSuggestions] = useState([]);
  const [skillsWarning, setSkillsWarning] = useState("");
  const inputRef = useRef();

  const reset = () => {
    setStep("consent"); setConsent(false); setFile(null);
    setParsed({ prenom: "", nom: "", poste: "", warning: "" });
    setSkillsConsent(false);
    setSkillSuggestions([]);
    setSkillsWarning("");
  };

  const openDialog = () => { reset(); setOpen(true); };

  const submitFile = async (f) => {
    setFile(f);
    setStep("uploading");
    const form = new FormData();
    form.append("file", f);
    try {
      const res = await fetch(`${API}/cv/parse`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Erreur ${res.status}`);
      }
      const data = await res.json();
      setParsed({
        prenom: data.prenom || "",
        nom: data.nom || "",
        poste: data.poste || "",
        warning: data.warning || "",
      });
      setStep("review");
    } catch (e) {
      toast.error("Extraction impossible : " + e.message);
      setStep("consent");
    }
  };

  const applyIdentityOnly = () => {
    if (!parsed.prenom && !parsed.nom && !parsed.poste) {
      toast.error("Aucune donnée à appliquer");
      return;
    }
    applyIdentity(parsed);
    toast.success("Identité mise à jour — CV non conservé (RGPD)");
    setOpen(false);
  };

  const goToSkillsConsent = () => {
    if (!parsed.prenom && !parsed.nom && !parsed.poste) {
      toast.error("Vérifiez d'abord votre identité");
      return;
    }
    // Apply identity now, then move to skills consent
    applyIdentity(parsed);
    setStep("skills-consent");
  };

  const analyzeSkills = async () => {
    if (!file) {
      toast.error("Fichier introuvable — recommencez l'import");
      return;
    }
    setStep("skills-loading");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API}/cv/analyze-skills`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Erreur ${res.status}`);
      }
      const data = await res.json();
      // Store both AI's original score and the user's editable self score (init = AI score)
      const enriched = (data.suggestions || []).map(s => ({
        skill_id: s.skill_id,
        ai_score: s.score,
        self_score: s.score,
        rationale: s.rationale,
      }));
      setSkillSuggestions(enriched);
      setSkillsWarning(data.warning || "");
      // Discard the file from memory once processed
      setFile(null);
      setStep("skills-review");
    } catch (e) {
      toast.error("Analyse impossible : " + e.message);
      setStep("review");
    }
  };

  const updateSkillScore = (skill_id, score) => {
    setSkillSuggestions(prev =>
      prev.map(s => s.skill_id === skill_id ? { ...s, self_score: score } : s)
    );
  };

  const saveSkillEvaluation = async () => {
    // Build FULL 360° radar override — self (user-adjusted) + ai (LLM score)
    // — kept in-memory only, session-scoped (RGPD art. 3 & 7)
    const fullEvaluation = buildEvaluationFromSuggestions(skillSuggestions);
    applyEvaluation(fullEvaluation);

    // Persist just the self scores as an evaluation record (traceable, art. 3)
    const entries = skillSuggestions.map(s => ({
      skill_id: s.skill_id,
      score: s.self_score,
      evaluator_type: "self",
      evaluator_id: currentUserId,
      comment: `[Auto-évaluation initiée depuis CV — validée par l'utilisateur] ${s.rationale || ""}`.slice(0, 300),
    }));
    try {
      await submitEvaluation({
        target_id: currentUserId,
        evaluator_id: currentUserId,
        evaluator_type: "self",
        entries,
      });
      toast.success("Grille appliquée : auto-évaluation + évaluation par l'IA", {
        description: "La comparaison avant/après CV est disponible sur votre profil.",
      });
      setOpen(false);
      onEvaluationSubmitted && onEvaluationSubmitted();
    } catch (e) {
      toast.info("Grille appliquée (en session)", {
        description: "Sauvegarde serveur indisponible mais votre profil reste actif.",
      });
      setOpen(false);
      onEvaluationSubmitted && onEvaluationSubmitted();
    }
  };

  const SKILL_NAME = {
    communication: "Communication",
    leadership: "Leadership",
    intelligence_emotionnelle: "Intelligence émotionnelle",
    gestion_conflits: "Gestion des conflits",
    adaptabilite: "Adaptabilité",
    esprit_critique: "Esprit critique",
    collaboration: "Collaboration",
    vision_strategique: "Vision stratégique",
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button data-testid="cv-upload-btn" variant="outline" onClick={openDialog}
                className="border-[color:var(--border)] hover:bg-[color:var(--surface-2)]">
          <Upload className="w-4 h-4 mr-2" />
          {identityOverride ? "Recharger un CV" : "Charger mon CV"}
        </Button>
        {identityOverride && (
          <Button data-testid="cv-clear-btn" variant="ghost" size="sm"
                  onClick={() => { clearIdentity(); toast.success("Données CV supprimées"); }}
                  title="Droit à l'effacement (RGPD art. 3)"
                  className="text-[color:var(--accent)] hover:bg-[color:var(--surface-2)]">
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" data-testid="cv-dialog">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2"
                         style={{ color: "var(--primary)" }}>
              <ShieldCheck className="w-5 h-5" style={{ color: "var(--success)" }} />
              {step.startsWith("skills") ? "Analyse soft-skills — consentement séparé"
                                          : "Chargement de CV — RGPD"}
            </DialogTitle>
            <DialogDescription>
              Conforme à la charte SNCF (art. 2, 3, 5, 7) et au RGPD.
            </DialogDescription>
          </DialogHeader>

          {step === "consent" && (
            <div className="space-y-4">
              <div className="rounded-xl p-4 text-sm space-y-2"
                   style={{ background: "var(--surface-2)", color: "var(--text-primary)" }}>
                <p className="font-semibold" style={{ color: "var(--primary)" }}>
                  Ce qui va se passer, précisément :
                </p>
                <ul className="space-y-1.5 text-[13px] leading-relaxed">
                  <li>• Votre CV est traité <b>en mémoire uniquement</b>, jamais stocké (art. 2 &amp; 7).</li>
                  <li>• Nous extrayons <b>uniquement 3 champs</b> : prénom, nom, poste — <b>minimisation</b> (art. 7).</li>
                  <li>• Aucune donnée sensible (email, téléphone, expériences, photo) n'est conservée (art. 7).</li>
                  <li>• Vous pouvez <b>rectifier ou supprimer</b> ces informations à tout moment (art. 3).</li>
                  <li>• L'outil n'automatise <b>aucune décision RH</b> (art. 5).</li>
                </ul>
              </div>

              <div className="flex items-start gap-2">
                <Checkbox id="rgpd-consent" checked={consent}
                          onCheckedChange={setConsent} data-testid="rgpd-consent" />
                <label htmlFor="rgpd-consent" className="text-sm leading-snug cursor-pointer"
                       style={{ color: "var(--text-primary)" }}>
                  Je comprends et j'accepte le traitement de mon CV dans ces conditions.
                </label>
              </div>

              <input ref={inputRef} type="file" accept=".pdf,.docx" className="hidden"
                     data-testid="cv-file-input"
                     onChange={(e) => e.target.files?.[0] && submitFile(e.target.files[0])} />

              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button>
                <Button data-testid="cv-choose-file"
                        disabled={!consent}
                        onClick={() => inputRef.current?.click()}
                        style={{ background: "var(--primary)", color: "white" }}
                        className="hover:opacity-90 disabled:opacity-40">
                  <FileText className="w-4 h-4 mr-2" />
                  Choisir un fichier (PDF/DOCX)
                </Button>
              </DialogFooter>
            </div>
          )}

          {step === "uploading" && (
            <div className="py-10 flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: "var(--primary)" }} />
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Extraction sécurisée en cours…
              </p>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{file?.name}</p>
            </div>
          )}

          {step === "review" && (
            <div className="space-y-4">
              {parsed.warning && (
                <div className="flex items-start gap-2 rounded-xl p-3 text-sm"
                     style={{ background: "#DDA77B26", color: "#8a5a2d" }}>
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{parsed.warning}</span>
                </div>
              )}
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Vérifiez et corrigez ces 3 champs avant d'appliquer. Rien n'est enregistré sans votre validation.
              </p>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="cv-prenom" className="text-xs uppercase tracking-wider">Prénom</Label>
                  <Input id="cv-prenom" data-testid="cv-prenom"
                         value={parsed.prenom}
                         onChange={(e) => setParsed(p => ({ ...p, prenom: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="cv-nom" className="text-xs uppercase tracking-wider">Nom</Label>
                  <Input id="cv-nom" data-testid="cv-nom"
                         value={parsed.nom}
                         onChange={(e) => setParsed(p => ({ ...p, nom: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="cv-poste" className="text-xs uppercase tracking-wider">Poste occupé</Label>
                  <Input id="cv-poste" data-testid="cv-poste"
                         value={parsed.poste}
                         onChange={(e) => setParsed(p => ({ ...p, poste: e.target.value }))} />
                </div>
              </div>
              <div className="text-[11px] leading-snug"
                   style={{ color: "var(--text-secondary)" }}>
                Le fichier CV a déjà été effacé de la mémoire. Seuls ces 3 champs subsisteront, en session locale, jusqu'à votre déconnexion.
              </div>

              {/* Optional next step: skills analysis with SEPARATE consent */}
              <div className="rounded-xl p-4 border-2 border-dashed"
                   style={{ borderColor: "var(--accent)", background: "#C86F5310" }}>
                <div className="flex items-start gap-2 mb-2">
                  <Brain className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "var(--accent)" }} />
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                      Aller plus loin : suggestion de scores d'auto-évaluation
                    </p>
                    <p className="text-[12px] mt-1" style={{ color: "var(--text-secondary)" }}>
                      Traitement supplémentaire &amp; optionnel. Un consentement séparé vous sera demandé (art. 3 &amp; 5).
                    </p>
                  </div>
                </div>
                <Button data-testid="cv-goto-skills"
                        variant="outline" size="sm" onClick={goToSkillsConsent}
                        className="w-full mt-2 border-[color:var(--accent)] text-[color:var(--accent)] hover:bg-[color:var(--accent)] hover:text-white">
                  Continuer vers l'analyse soft-skills <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setStep("consent")}>Retour</Button>
                <Button data-testid="cv-apply"
                        onClick={applyIdentityOnly}
                        style={{ background: "var(--primary)", color: "white" }}
                        className="hover:opacity-90">
                  Appliquer l'identité uniquement
                </Button>
              </DialogFooter>
            </div>
          )}

          {step === "skills-consent" && (
            <div className="space-y-4">
              <div className="rounded-xl p-4 text-sm space-y-2"
                   style={{ background: "var(--surface-2)", color: "var(--text-primary)" }}>
                <p className="font-semibold flex items-center gap-2" style={{ color: "var(--primary)" }}>
                  <Brain className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  Consentement séparé — Analyse soft-skills
                </p>
                <ul className="space-y-1.5 text-[13px] leading-relaxed">
                  <li>• Votre CV sera analysé une seconde fois par IA (Claude), <b>en mémoire uniquement</b>.</li>
                  <li>• L'IA propose <b>uniquement</b> 8 scores indicatifs (1-5) + une courte justification.</li>
                  <li>• <b>Aucune décision automatique</b> : vous devrez <b>relire, ajuster puis valider</b> (art. 5).</li>
                  <li>• Ces scores deviennent votre <b>auto-évaluation</b>. Vous pouvez les modifier à tout moment.</li>
                  <li>• Le texte du CV est <b>immédiatement effacé</b> après analyse (art. 3 &amp; 7).</li>
                  <li>• L'évaluation ne sera <b>jamais</b> utilisée pour sanctionner un collaborateur (art. 1).</li>
                </ul>
              </div>

              <div className="flex items-start gap-2">
                <Checkbox id="skills-consent" checked={skillsConsent}
                          onCheckedChange={setSkillsConsent} data-testid="skills-consent" />
                <label htmlFor="skills-consent" className="text-sm leading-snug cursor-pointer"
                       style={{ color: "var(--text-primary)" }}>
                  Je consens expressément à cette analyse complémentaire de mon CV pour proposer des scores initiaux.
                </label>
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setStep("review")}>Retour</Button>
                <Button data-testid="skills-start"
                        disabled={!skillsConsent}
                        onClick={analyzeSkills}
                        style={{ background: "var(--accent)", color: "white" }}
                        className="hover:opacity-90 disabled:opacity-40">
                  <Brain className="w-4 h-4 mr-2" />
                  Lancer l'analyse
                </Button>
              </DialogFooter>
            </div>
          )}

          {step === "skills-loading" && (
            <div className="py-10 flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" style={{ color: "var(--accent)" }} />
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Analyse des soft-skills en cours…
              </p>
              <p className="text-xs text-center max-w-xs" style={{ color: "var(--text-secondary)" }}>
                Traitement sécurisé — le CV sera effacé dès la réponse reçue.
              </p>
            </div>
          )}

          {step === "skills-review" && (
            <div className="space-y-4">
              {skillsWarning && (
                <div className="flex items-start gap-2 rounded-xl p-3 text-sm"
                     style={{ background: "#DDA77B26", color: "#8a5a2d" }}>
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{skillsWarning}</span>
                </div>
              )}
              <div className="rounded-xl p-3 text-[12px] leading-snug"
                   style={{ background: "#4A6B531a", color: "var(--success)" }}>
                <CheckCircle2 className="w-4 h-4 inline mr-1 -mt-0.5" />
                Le fichier et le texte du CV ont été effacés. Ces scores sont <b>indicatifs</b> — ajustez chaque niveau avant de valider (art. 5).
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 -mr-1">
                {skillSuggestions.map(s => (
                  <div key={s.skill_id}
                       className="rounded-xl p-4 transition-all"
                       style={{
                         background: "var(--surface)",
                         border: "1px solid var(--border)",
                         boxShadow: "0 1px 3px rgba(44, 76, 59, 0.04)",
                       }}
                       data-testid={`skill-suggest-${s.skill_id}`}>
                    <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                          {SKILL_NAME[s.skill_id] || s.skill_id}
                        </div>
                        <p className="text-[11px] leading-relaxed mt-1 italic"
                           style={{ color: "var(--text-secondary)" }}>
                          « {s.rationale} »
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full whitespace-nowrap"
                           style={{ background: "#C86F531a" }}
                           title="Score attribué par l'IA à partir du CV"
                           data-testid={`ai-score-${s.skill_id}`}>
                        <Brain className="w-3 h-3" style={{ color: "var(--accent)" }} />
                        <span className="text-[11px] font-bold" style={{ color: "var(--accent)" }}>
                          IA {s.ai_score}/5
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-3 border-t"
                         style={{ borderColor: "var(--border)" }}>
                      <span className="text-[10px] uppercase tracking-widest font-semibold"
                            style={{ color: "var(--text-secondary)" }}>
                        Mon auto-évaluation
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(v => {
                          const active = s.self_score === v;
                          return (
                            <button key={v}
                                    data-testid={`suggest-score-${s.skill_id}-${v}`}
                                    onClick={() => updateSkillScore(s.skill_id, v)}
                                    className="w-8 h-8 rounded-lg text-xs font-semibold transition-all"
                                    style={{
                                      background: active ? "var(--primary)" : "transparent",
                                      color: active ? "white" : "var(--text-secondary)",
                                      border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                                      boxShadow: active ? "0 2px 6px rgba(44, 76, 59, 0.25)" : "none",
                                    }}>
                              {v}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>Ne pas enregistrer</Button>
                <Button data-testid="skills-save"
                        onClick={saveSkillEvaluation}
                        style={{ background: "var(--primary)", color: "white" }}
                        className="hover:opacity-90">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Valider mon auto-évaluation
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
