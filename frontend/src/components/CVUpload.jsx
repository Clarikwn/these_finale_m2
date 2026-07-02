import { useState, useRef } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Upload, ShieldCheck, FileText, Loader2, AlertTriangle, Trash2 } from "lucide-react";
import { API } from "@/lib/api";
import { useRole } from "@/context/RoleContext";
import { toast } from "sonner";

export default function CVUpload() {
  const { applyIdentity, identityOverride, clearIdentity } = useRole();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("consent"); // consent | uploading | review
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState({ prenom: "", nom: "", poste: "", warning: "" });
  const inputRef = useRef();

  const reset = () => {
    setStep("consent"); setConsent(false); setFile(null);
    setParsed({ prenom: "", nom: "", poste: "", warning: "" });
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

  const validate = () => {
    if (!parsed.prenom && !parsed.nom && !parsed.poste) {
      toast.error("Aucune donnée à appliquer");
      return;
    }
    applyIdentity(parsed);
    toast.success("Identité mise à jour — CV non conservé (RGPD)", {
      description: "Vous pouvez à tout moment supprimer ces données depuis le bouton dédié.",
    });
    setOpen(false);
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
        <DialogContent className="max-w-lg" data-testid="cv-dialog">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2"
                         style={{ color: "var(--primary)" }}>
              <ShieldCheck className="w-5 h-5" style={{ color: "var(--success)" }} />
              Chargement de CV — RGPD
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
                  <li>• Votre CV est traité <b>en mémoire uniquement</b>, jamais stocké sur nos serveurs (art. 2 &amp; 7).</li>
                  <li>• Nous extrayons <b>uniquement 3 champs</b> : prénom, nom, poste occupé — principe de <b>minimisation</b> (art. 7).</li>
                  <li>• Aucune donnée sensible (email, téléphone, expériences, photo) n'est conservée (art. 7).</li>
                  <li>• Vous pouvez <b>rectifier ou supprimer</b> ces informations à tout moment (art. 3).</li>
                  <li>• L'outil n'automatise <b>aucune décision RH</b> ; les résultats restent un support de dialogue (art. 5).</li>
                </ul>
              </div>

              <div className="flex items-start gap-2">
                <Checkbox id="rgpd-consent" checked={consent}
                          onCheckedChange={setConsent} data-testid="rgpd-consent" />
                <label htmlFor="rgpd-consent" className="text-sm leading-snug cursor-pointer"
                       style={{ color: "var(--text-primary)" }}>
                  Je comprends et j'accepte le traitement de mon CV dans les conditions ci-dessus.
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
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                {file?.name}
              </p>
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
                Le fichier CV a déjà été effacé de la mémoire. Seuls ces 3 champs subsisteront, en session locale, jusqu'à votre déconnexion ou clic sur « supprimer ».
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setStep("consent")}>Retour</Button>
                <Button data-testid="cv-apply"
                        onClick={validate}
                        style={{ background: "var(--primary)", color: "white" }}
                        className="hover:opacity-90">
                  Appliquer à mon profil
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
