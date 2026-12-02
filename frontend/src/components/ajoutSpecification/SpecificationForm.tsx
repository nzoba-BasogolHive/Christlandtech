import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import {
  createDashboardSpecification,
  getSpecificationCategories,
} from "../../hooks/useFetchQuery";
import type {
  SpecificationCategorie,
  SpecificationType,
  SpecificationNiveau,
  SpecificationPayload,
} from "../../hooks/useFetchQuery";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#00A9DC] focus:ring-2 focus:ring-sky-100";
const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

type AssociationBlock = {
  uid: number;
  categorie_id: string;
  sous_categorie_ids: number[];
  niveau: SpecificationNiveau;
  obligatoire: boolean;
  ordre_liaison: string;
};

const SpecificationForm: React.FC = () => {
  const navigate = useNavigate();
  const nextUid = useRef(1);
  const emptyBlock = (): AssociationBlock => ({
    uid: ++nextUid.current, categorie_id: "", sous_categorie_ids: [],
    niveau: "produit", obligatoire: false, ordre_liaison: "0",
  });
  const [categories, setCategories] = useState<SpecificationCategorie[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [libelle, setLibelle] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<SpecificationType>("text");
  const [unite, setUnite] = useState("");
  const [ordre, setOrdre] = useState("0");
  const [associations, setAssociations] = useState<AssociationBlock[]>([
    { uid: 1, categorie_id: "", sous_categorie_ids: [], niveau: "produit", obligatoire: false, ordre_liaison: "0" },
  ]);
  const [actif, setActif] = useState(true);
  const [optionsText, setOptionsText] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const rows = await getSpecificationCategories();
        if (!cancelled) setCategories(rows);
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Impossible de charger les catégories.");
        }
      } finally {
        if (!cancelled) setLoadingCategories(false);
      }
    }
    void loadCategories();
    return () => { cancelled = true; };
  }, []);

  function updateBlock(uid: number, patch: Partial<AssociationBlock>) {
    setAssociations((prev) => prev.map((b) => b.uid === uid ? { ...b, ...patch } : b));
  }

  function toggleSubcategory(uid: number, id: number, checked: boolean) {
    setAssociations((prev) => prev.map((b) => b.uid === uid ? {
      ...b,
      sous_categorie_ids: checked
        ? [...new Set([...b.sous_categorie_ids, id])]
        : b.sous_categorie_ids.filter((x) => x !== id),
    } : b));
  }

  function addBlock() {
    setAssociations((prev) => [...prev, emptyBlock()]);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(null);

    if (!libelle.trim() || !associations.length || associations.some((b) => !b.categorie_id)) {
      setError("Renseigne le nom et une catégorie principale dans chaque bloc.");
      return;
    }
    if (new Set(associations.map((b) => b.categorie_id)).size !== associations.length) {
      setError("Une catégorie principale ne peut apparaître qu'une seule fois.");
      return;
    }

    const cleanCode = code.trim();
    if (cleanCode && !/^[a-zA-Z0-9_-]+$/.test(cleanCode)) {
      setError("Le code technique ne doit contenir que des lettres sans accent, chiffres, _ ou -.");
      return;
    }

    const values = optionsText
      .split(/[\n,;]+/)
      .map((value) => value.trim())
      .filter(Boolean);

    if (type === "choice") {
      if (!values.length) {
        setError("Ajoute au moins une option pour une caractéristique de type liste de choix.");
        return;
      }
      if (new Set(values.map((value) => value.toLocaleLowerCase("fr"))).size !== values.length) {
        setError("Les options doivent être différentes.");
        return;
      }
    }

    const payload: SpecificationPayload = {
      libelle: libelle.trim(),
      ...(cleanCode ? { code: cleanCode } : {}),
      type,
      unite: unite.trim(),
      ordre: Number(ordre) || 0,
      actif,
      associations: associations.map((b) => ({
        categorie_id: Number(b.categorie_id),
        sous_categorie_ids: b.sous_categorie_ids,
        niveau: b.niveau,
        obligatoire: b.obligatoire,
        ordre_liaison: Number(b.ordre_liaison) || 0,
      })),
      ...(type === "choice" ? { valeurs: values } : {}),
    };

    setSaving(true);
    try {
      await createDashboardSpecification(payload);
      navigate("/dashboard?tab=specifications", {
        replace: true,
        state: { flash: "Caractéristique créée avec succès !" },
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Impossible d'enregistrer cette caractéristique.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="w-full min-w-0 lg:w-3/4 rounded-xl bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Nouvelle caractéristique technique</h2>
        <p className="mt-1 text-sm text-gray-500">Définis la caractéristique et les catégories où elle doit apparaître.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="spec-libelle" className={labelClass}>Nom de la caractéristique *</label>
            <input id="spec-libelle" className={inputClass} value={libelle} onChange={(e) => setLibelle(e.target.value)} required maxLength={120} placeholder="Ex. Mémoire RAM" />
          </div>

          <div>
            <label htmlFor="spec-code" className={labelClass}>Code technique (facultatif)</label>
            <input id="spec-code" className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} maxLength={80} placeholder="Ex. memoire_ram" />
            <p className="mt-1 text-xs text-gray-500">Si vide, le backend génère le code automatiquement.</p>
          </div>

          <div>
            <label htmlFor="spec-type" className={labelClass}>Type de valeur *</label>
            <select id="spec-type" className={inputClass} value={type} onChange={(e) => setType(e.target.value as SpecificationType)}>
              <option value="text">Texte</option>
              <option value="int">Nombre entier</option>
              <option value="dec">Nombre décimal</option>
              <option value="bool">Oui / Non</option>
              <option value="choice">Liste de choix</option>
            </select>
          </div>

          <div>
            <label htmlFor="spec-unite" className={labelClass}>Unité (facultatif)</label>
            <input id="spec-unite" className={inputClass} value={unite} onChange={(e) => setUnite(e.target.value)} maxLength={20} placeholder="Ex. Go, pouces, mAh" />
          </div>

          <div>
            <label htmlFor="spec-ordre" className={labelClass}>Ordre d'affichage</label>
            <input id="spec-ordre" type="number" step="1" className={inputClass} value={ordre} onChange={(e) => setOrdre(e.target.value)} />
          </div>
        </div>

        {type === "choice" && (
          <div>
            <label htmlFor="spec-options" className={labelClass}>Options proposées *</label>
            <textarea id="spec-options" rows={4} className={inputClass} value={optionsText} onChange={(e) => setOptionsText(e.target.value)} required placeholder={"8 Go\n16 Go\n32 Go"} />
            <p className="mt-1 text-xs text-gray-500">Une option par ligne, ou séparée par une virgule.</p>
          </div>
        )}

        <div className="space-y-4 border-t border-gray-100 pt-5">
          <div>
            <h3 className="font-semibold text-gray-900">Association aux catégories</h3>
            <p className="mt-1 text-xs text-gray-500">Ajoute une ou plusieurs catégories et sélectionne les sous-catégories concernées pour chacune.</p>
          </div>
          {associations.map((block, index) => {
            const root = categories.find((c) => String(c.id) === block.categorie_id);
            return (
              <div key={block.uid} className="rounded-xl border border-sky-100 bg-sky-50/30 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-gray-800">Catégorie {index + 1}</h4>
                  <button type="button" disabled={saving || associations.length === 1}
                    onClick={() => setAssociations((prev) => prev.filter((b) => b.uid !== block.uid))}
                    className="inline-flex items-center gap-1 text-xs text-rose-700 disabled:opacity-30">
                    <Trash2 size={14} /> Retirer
                  </button>
                </div>
                <label htmlFor={`spec-categorie-${block.uid}`} className={labelClass}>Catégorie principale *</label>
                <select id={`spec-categorie-${block.uid}`} className={inputClass} required
                  value={block.categorie_id} disabled={loadingCategories || saving}
                  onChange={(e) => updateBlock(block.uid, { categorie_id: e.target.value, sous_categorie_ids: [] })}>
                  <option value="">{loadingCategories ? "Chargement…" : "Choisir une catégorie"}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}
                    disabled={associations.some((b) => b.uid !== block.uid && b.categorie_id === String(c.id))}>{c.nom}</option>)}
                </select>

                {root && (
                  <div className="mt-4">
                    <p className={labelClass}>Sous-catégories concernées</p>
                    {root.sous_categories.length ? (
                      <div className="grid grid-cols-1 gap-2 rounded-lg border bg-white p-3 sm:grid-cols-2">
                        {root.sous_categories.map((sub) => <label key={sub.id} className="flex items-center gap-2 text-sm text-gray-700">
                          <input type="checkbox" checked={block.sous_categorie_ids.includes(sub.id)}
                            onChange={(e) => toggleSubcategory(block.uid, sub.id, e.target.checked)}
                            className="h-4 w-4 accent-[#00A9DC]" />
                          {sub.nom}
                        </label>)}
                      </div>
                    ) : <p className="rounded-lg bg-gray-50 p-3 text-xs text-gray-500">Aucune sous-catégorie disponible.</p>}
                    <p className="mt-2 text-xs text-gray-500">Sans sélection, la caractéristique est associée à la catégorie principale uniquement.</p>
                  </div>
                )}

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor={`spec-niveau-${block.uid}`}>Niveau</label>
                    <select id={`spec-niveau-${block.uid}`} className={inputClass} value={block.niveau}
                      onChange={(e) => updateBlock(block.uid, { niveau: e.target.value as SpecificationNiveau })}>
                      <option value="produit">Produit</option>
                      <option value="variante">Variante</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`spec-ordre-${block.uid}`} className={labelClass}>Ordre dans cette catégorie</label>
                    <input id={`spec-ordre-${block.uid}`} className={inputClass} type="number" value={block.ordre_liaison}
                      onChange={(e) => updateBlock(block.uid, { ordre_liaison: e.target.value })} />
                  </div>
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={block.obligatoire} className="h-4 w-4 accent-[#00A9DC]"
                    onChange={(e) => updateBlock(block.uid, { obligatoire: e.target.checked })} />
                  Champ obligatoire pour cette catégorie
                </label>
              </div>
            );
          })}
          <button type="button" onClick={addBlock} disabled={saving || loadingCategories || associations.length >= categories.length}
            className="inline-flex items-center gap-2 rounded-lg border border-[#00A9DC] px-4 py-2 text-sm font-semibold text-[#008db9] hover:bg-sky-50 disabled:opacity-50">
            <Plus size={16} /> Ajouter une autre catégorie
          </button>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={actif} onChange={(e) => setActif(e.target.checked)} className="h-4 w-4 accent-[#00A9DC]" />
            Caractéristique active
          </label>
        </div>

        {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
          <button type="button" onClick={() => navigate("/dashboard?tab=specifications")} disabled={saving} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">Annuler</button>
          <button type="submit" disabled={saving || loadingCategories} className="rounded-lg bg-[#00A9DC] px-6 py-2.5 text-sm font-medium text-white hover:bg-sky-600 disabled:opacity-50">
            {saving ? "Enregistrement…" : "Ajouter la caractéristique"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default SpecificationForm;
