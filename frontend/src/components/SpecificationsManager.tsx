import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Edit3, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { api, authedFetch } from "../hooks/useFetchQuery";

type SpecType = "text" | "int" | "dec" | "bool" | "choice";
type Niveau = "produit" | "variante";

type SousCategorie = { id: number; nom: string; slug: string; parent_id: number };
type Categorie = {
  id: number;
  nom: string;
  slug: string;
  parent_id: null;
  sous_categories: SousCategorie[];
};
type OptionSpec = { id: number; valeur: string; slug: string };
type Liaison = {
  categorie_id: number;
  categorie_nom: string;
  parent_id: number | null;
  niveau: Niveau | null;
  obligatoire: boolean;
  ordre: number;
};
type Specification = {
  id: number;
  code: string;
  libelle: string;
  type: SpecType;
  unite: string;
  ordre: number;
  actif: boolean;
  utilisations: { produits: number; variantes: number };
  valeurs: OptionSpec[];
  liaisons: Liaison[];
};

// Une seule modale React pour les confirmations et la saisie d'un nom.
// Les opérations sont lancées uniquement après confirmation explicite.
type ActionDialog =
  | { type: "toggle-active"; attr: Specification }
  | { type: "detach"; specificationId: number; libelle: string; categorieId: number; categorieNom: string }
  | { type: "rename-option"; specificationId: number; option: OptionSpec }
  | { type: "delete-option"; specificationId: number; option: OptionSpec };

type AssociationBlock = {
  uid: number;
  categorie_id: string;
  sous_categorie_ids: number[];
  niveau: Niveau;
  obligatoire: boolean;
  ordre_liaison: string;
  dirty: boolean;
};

type FormData = {
  libelle: string;
  code: string;
  type: SpecType;
  unite: string;
  ordre: string;
  actif: boolean;
  associations: AssociationBlock[];
  nouvelles_options: string;
};

const TYPE_LABELS: Record<SpecType, string> = {
  text: "Texte", int: "Nombre entier", dec: "Nombre décimal",
  bool: "Oui / Non", choice: "Liste de choix",
};

const emptyForm = (): FormData => ({
  libelle: "", code: "", type: "text", unite: "", ordre: "0", actif: true,
  associations: [], nouvelles_options: "",
});

// Utilise la configuration URL et la gestion de JWT/refresh déjà présentes
// dans src/hooks/useFetchQuery.tsx : pas de nouveau stockage de token.
async function specRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await authedFetch(api(path), init);
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    let detail = body?.detail || body?.error;
    if (!detail && body && typeof body === "object") {
      detail = Object.entries(body)
        .map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(", ") : String(v)}`)
        .join(" • ");
    }
    throw new Error(detail || `Erreur HTTP ${res.status}`);
  }
  return body as T;
}

const ROOT = "/api/dashboard/specifications/";
const PAGE_SIZE = 10; // Nombre de caractéristiques affichées par page
const inputClass = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#00A9DC] focus:ring-2 focus:ring-sky-100";
const labelClass = "block mb-1.5 text-sm font-medium text-gray-700";

export default function SpecificationsManager() {
  const navigate = useNavigate();
  const associationUid = useRef(0);
  const newBlock = (): AssociationBlock => ({
    uid: ++associationUid.current,
    categorie_id: "",
    sous_categorie_ids: [],
    niveau: "produit",
    obligatoire: false,
    ordre_liaison: "0",
    dirty: true,
  });
  const [items, setItems] = useState<Specification[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"tous" | "actifs" | "inactifs">("tous");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Specification | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [optionSaving, setOptionSaving] = useState<number | null>(null);
  const [actionDialog, setActionDialog] = useState<ActionDialog | null>(null);
  const [actionValue, setActionValue] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  function closeActionDialog() {
    if (actionLoading) return;
    setActionDialog(null);
    setActionError(null);
  }

  function showActionDialog(action: ActionDialog) {
    setActionError(null);
    setActionValue(action.type === "rename-option" ? action.option.valeur : "");
    setActionDialog(action);
  }


  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [specs, cats] = await Promise.all([
        specRequest<Specification[]>(ROOT + "?actif=tous"),
        specRequest<Categorie[]>(ROOT + "categories/"),
      ]);
      setItems(Array.isArray(specs) ? specs : []);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de charger les caractéristiques.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);


  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("fr");
    return items.filter((a) => {
      if (statusFilter === "actifs" && !a.actif) return false;
      if (statusFilter === "inactifs" && a.actif) return false;
      if (categoryFilter) {
        const id = Number(categoryFilter);
        if (!a.liaisons.some((l) => l.categorie_id === id || l.parent_id === id)) return false;
      }
      return !term || `${a.libelle} ${a.code} ${a.liaisons.map((l) => l.categorie_nom).join(" ")}`
        .toLocaleLowerCase("fr").includes(term);
    });
  }, [items, search, categoryFilter, statusFilter]);

  // Pagination côté frontend : l'API actuelle renvoie une liste complète.
  // On applique d'abord la recherche et les filtres, puis la pagination.
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter]);

  useEffect(() => {
    setPage((previous) => Math.min(previous, totalPages));
  }, [totalPages]);

  // Affiche au maximum cinq numéros de page, même si la liste s'agrandit.
  const firstPageNumber = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => firstPageNumber + index
  );

  function openCreate() {
    navigate("/dashboard/Ajouter_specification");
  }

  function blocksFromAttribute(attr: Specification): AssociationBlock[] {
    // Récupère TOUTES les catégories parentes déjà liées, pas seulement la première.
    const roots = [...new Set(attr.liaisons.map((l) => l.parent_id ?? l.categorie_id))];
    if (!roots.length) return [newBlock()];
    return roots.map((rootId) => {
      const parent = attr.liaisons.find((l) => l.categorie_id === rootId);
      const children = attr.liaisons.filter((l) => l.parent_id === rootId);
      const reference = parent ?? children[0];
      return {
        uid: ++associationUid.current,
        categorie_id: String(rootId),
        sous_categorie_ids: children.map((l) => l.categorie_id),
        niveau: reference?.niveau ?? "produit",
        obligatoire: reference?.obligatoire ?? false,
        ordre_liaison: String(reference?.ordre ?? 0),
        dirty: false,
      };
    });
  }

  function openEdit(attr: Specification) {
    setEditing(attr);
    setForm({
      libelle: attr.libelle,
      code: attr.code,
      type: attr.type,
      unite: attr.unite || "",
      ordre: String(attr.ordre),
      actif: attr.actif,
      associations: blocksFromAttribute(attr),
      nouvelles_options: "",
    });
    setFormError(null);
    setModal(true);
  }

  function updateBlock(uid: number, patch: Partial<AssociationBlock>) {
    setForm((prev) => ({
      ...prev,
      associations: prev.associations.map((b) => b.uid === uid ? { ...b, ...patch, dirty: true } : b),
    }));
  }

  function changeRoot(uid: number, value: string) {
    updateBlock(uid, { categorie_id: value, sous_categorie_ids: [] });
  }

  function toggleSubcategory(uid: number, id: number, checked: boolean) {
    setForm((prev) => ({
      ...prev,
      associations: prev.associations.map((b) => b.uid === uid ? {
        ...b,
        dirty: true,
        sous_categorie_ids: checked
          ? [...new Set([...b.sous_categorie_ids, id])]
          : b.sous_categorie_ids.filter((x) => x !== id),
      } : b),
    }));
  }

  function addAssociation() {
    setForm((prev) => ({ ...prev, associations: [...prev.associations, newBlock()] }));
  }

  function removeNewAssociation(uid: number) {
    setForm((prev) => ({
      ...prev,
      associations: prev.associations.filter((b) => b.uid !== uid),
    }));
  }

  function existingRoot(rootId: string): boolean {
    return Boolean(editing && rootId && editing.liaisons.some(
      (l) => l.categorie_id === Number(rootId) || l.parent_id === Number(rootId)
    ));
  }

  function parseOptions(s: string) {
    return s.split(/[\n,;]+/).map((v) => v.trim()).filter(Boolean);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const libelle = form.libelle.trim();
    const blocs = form.associations;
    if (!libelle || !blocs.length || blocs.some((b) => !b.categorie_id)) {
      setFormError("Indique le nom et une catégorie principale pour chaque bloc.");
      return;
    }
    if (new Set(blocs.map((b) => b.categorie_id)).size !== blocs.length) {
      setFormError("Chaque catégorie principale ne peut être sélectionnée qu'une seule fois.");
      return;
    }
    const values = form.type === "choice" ? parseOptions(form.nouvelles_options) : [];
    const payload = {
      libelle,
      type: form.type,
      unite: form.unite.trim(),
      ordre: Number(form.ordre) || 0,
      actif: form.actif,
      // On n'envoie que les blocs réellement modifiés. Ainsi, des liaisons
      // historiques/inactives restent intactes lors d'une modification du nom.
      ...(blocs.some((b) => b.dirty) ? {
        associations: blocs.filter((b) => b.dirty).map((b) => ({
          categorie_id: Number(b.categorie_id),
          sous_categorie_ids: b.sous_categorie_ids,
          niveau: b.niveau,
          obligatoire: b.obligatoire,
          ordre_liaison: Number(b.ordre_liaison) || 0,
        })),
      } : {}),
      ...(editing ? {} : (form.code.trim() ? { code: form.code.trim() } : {})),
      ...(values.length ? { valeurs: values } : {}),
    };
    setSaving(true);
    try {
      await specRequest<Specification>(
        editing ? `${ROOT}${editing.id}/` : ROOT,
        { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) }
      );
      setModal(false);
      setEditing(null);
      setNotice(editing ? "Caractéristique mise à jour." : "Caractéristique créée.");
      await refresh();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  // Ces fonctions affichent des modales React : aucune boîte native.
  function switchActive(attr: Specification) {
    showActionDialog({ type: "toggle-active", attr });
  }

  function detachRoot(rootId: string) {
    if (!editing || !rootId) return;
    const categorieId = Number(rootId);
    const categorieNom = categories.find((c) => c.id === categorieId)?.nom || "cette catégorie";
    showActionDialog({
      type: "detach",
      specificationId: editing.id,
      libelle: editing.libelle,
      categorieId,
      categorieNom,
    });
  }

  function renameOption(option: OptionSpec) {
    if (!editing) return;
    showActionDialog({ type: "rename-option", specificationId: editing.id, option });
  }

  function deleteOption(option: OptionSpec) {
    if (!editing) return;
    showActionDialog({ type: "delete-option", specificationId: editing.id, option });
  }

  async function confirmActionDialog() {
    if (!actionDialog || actionLoading) return;

    const action = actionDialog;
    const value = actionValue.trim();
    if (action.type === "rename-option") {
      if (!value) {
        setActionError("Le nom de l'option ne peut pas être vide.");
        return;
      }
      if (value.length > 120) {
        setActionError("Le nom doit contenir 120 caractères maximum.");
        return;
      }
      if (value === action.option.valeur) {
        setActionDialog(null);
        return;
      }
    }

    setActionLoading(true);
    setActionError(null);
    setError(null);

    try {
      switch (action.type) {
        case "toggle-active": {
          const attr = action.attr;
          if (attr.actif) {
            await specRequest(`${ROOT}${attr.id}/`, { method: "DELETE" });
          } else {
            await specRequest(`${ROOT}${attr.id}/`, {
              method: "PATCH",
              body: JSON.stringify({ actif: true }),
            });
          }
          setNotice(
            attr.actif
              ? "Caractéristique désactivée (valeurs des produits conservées)."
              : "Caractéristique réactivée."
          );
          break;
        }
        case "detach": {
          await specRequest(`${ROOT}${action.specificationId}/liaisons/${action.categorieId}/`, {
            method: "DELETE",
          });
          setModal(false);
          setEditing(null);
          setNotice("Association retirée sans supprimer les valeurs des produits.");
          break;
        }
        case "rename-option": {
          setOptionSaving(action.option.id);
          await specRequest(`${ROOT}${action.specificationId}/options/${action.option.id}/`, {
            method: "PATCH",
            body: JSON.stringify({ valeur: value }),
          });
          const fresh = await specRequest<Specification>(`${ROOT}${action.specificationId}/`);
          setEditing(fresh);
          setNotice("Option renommée avec succès.");
          break;
        }
        case "delete-option": {
          setOptionSaving(action.option.id);
          await specRequest(`${ROOT}${action.specificationId}/options/${action.option.id}/`, {
            method: "DELETE",
          });
          const fresh = await specRequest<Specification>(`${ROOT}${action.specificationId}/`);
          setEditing(fresh);
          setNotice("Option supprimée avec succès.");
          break;
        }
      }

      setActionDialog(null);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Opération impossible.");
    } finally {
      setOptionSaving(null);
      setActionLoading(false);
    }
  }

  const actionTitle = actionDialog?.type === "toggle-active"
    ? `${actionDialog.attr.actif ? "Désactiver" : "Réactiver"} la caractéristique ?`
    : actionDialog?.type === "detach"
    ? "Dissocier la caractéristique ?"
    : actionDialog?.type === "rename-option"
    ? "Modifier une option"
    : "Supprimer cette option ?";

  const actionDescription = actionDialog?.type === "toggle-active"
    ? `« ${actionDialog.attr.libelle} » — Les valeurs déjà enregistrées sur les produits seront conservées.`
    : actionDialog?.type === "detach"
    ? `Retirer « ${actionDialog.libelle} » de « ${actionDialog.categorieNom} » et de ses sous-catégories ? Les valeurs des produits seront conservées.`
    : actionDialog?.type === "rename-option"
    ? `Renommer l'option « ${actionDialog.option.valeur} ».`
    : actionDialog?.type === "delete-option"
    ? `Supprimer l'option « ${actionDialog.option.valeur} » ? La suppression sera refusée si des produits l'utilisent.`
    : "";

  const destructiveAction = actionDialog?.type === "detach"
    || actionDialog?.type === "delete-option"
    || (actionDialog?.type === "toggle-active" && actionDialog.attr.actif);

  const actionButtonLabel = actionDialog?.type === "rename-option"
    ? "Enregistrer"
    : actionDialog?.type === "detach"
    ? "Dissocier"
    : actionDialog?.type === "delete-option"
    ? "Supprimer l'option"
    : actionDialog?.type === "toggle-active" && actionDialog.attr.actif
    ? "Désactiver"
    : "Réactiver";

  return (
    <section className="space-y-4" aria-label="Gestion des caractéristiques techniques">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Caractéristiques techniques</h2>
          <p className="text-xs text-gray-500">{items.length} enregistrée(s) · {filtered.length} affichée(s)</p>
        </div>
        <button type="button" onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#00A9DC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#008db9]">
          <Plus size={17} /> Ajouter une caractéristique
        </button>
      </div>

      {notice && <div role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} /> {notice}</div>}
      {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="relative block sm:col-span-1">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input className={`${inputClass} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom ou code..." />
        </label>
        <select className={inputClass} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
        <select className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="Filtrer par statut">
          <option value="tous">Tous les statuts</option>
          <option value="actifs">Actives</option>
          <option value="inactifs">Inactives</option>
        </select>
      </div>

      {loading ? <div className="py-8 text-center text-sm text-gray-500">Chargement des caractéristiques...</div> : (
        <div className="overflow-x-auto rounded-lg border border-gray-100">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs font-medium text-gray-600">
              <tr>
                <th className="px-3 py-3">Caractéristique</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Catégorie / Sous-catégories</th>
                <th className="px-3 py-3">Statut</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? paginatedItems.map((a) => {
                const rootIds = [...new Set(a.liaisons.map((l) => l.parent_id ?? l.categorie_id))];
                return (
                  <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-3 py-3 align-top">
                      <div className="font-medium text-gray-900">{a.libelle}</div>
                      <div className="text-xs text-gray-400">{a.code}{a.unite ? ` · ${a.unite}` : ""}</div>
                      <div className="mt-1 text-xs text-gray-400">{a.utilisations.produits} produit(s), {a.utilisations.variantes} variante(s)</div>
                    </td>
                    <td className="px-3 py-3 align-top text-gray-600">{TYPE_LABELS[a.type]}</td>
                    <td className="px-3 py-3 align-top text-xs text-gray-600">
                      {rootIds.length ? rootIds.map((id) => {
                        const root = a.liaisons.find((l) => l.categorie_id === id);
                        const kids = a.liaisons.filter((l) => l.parent_id === id);
                        const catName = root?.categorie_nom ?? categories.find((c) => c.id === id)?.nom ?? `Catégorie ${id}`;
                        return (
                          <div key={id} className="mb-1 last:mb-0">
                            <div className="font-medium text-gray-700">{catName}</div>
                            {!!kids.length && <div className="pl-2 text-gray-500">↳ {kids.map((l) => l.categorie_nom).join(", ")}</div>}
                          </div>
                        );
                      }) : <span className="text-amber-700">Sans catégorie principale</span>}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${a.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {a.actif ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(a)} type="button" title="Modifier"
                          className="rounded-lg p-2 text-[#008db9] hover:bg-sky-50" aria-label={`Modifier ${a.libelle}`}><Edit3 size={17} /></button>
                        <button onClick={() => switchActive(a)} type="button"
                          title={a.actif ? "Désactiver" : "Réactiver"} aria-label={`${a.actif ? "Désactiver" : "Réactiver"} ${a.libelle}`}
                          className={`rounded-lg p-2 ${a.actif ? "text-rose-600 hover:bg-rose-50" : "text-emerald-700 hover:bg-emerald-50"}`}>
                          {a.actif ? <Trash2 size={17} /> : <RotateCcw size={17} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : <tr><td colSpan={5} className="py-10 text-center text-gray-500">Aucune caractéristique trouvée.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination des caractéristiques, après filtrage. */}
      {!loading && filtered.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-3 sm:flex-row">
          <p className="text-xs text-gray-500">
            Affichage de {(currentPage - 1) * PAGE_SIZE + 1} à{" "}
            {Math.min(currentPage * PAGE_SIZE, filtered.length)} sur {filtered.length} caractéristique(s)
          </p>

          {totalPages > 1 && (
            <nav aria-label="Pagination des caractéristiques" className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={currentPage === 1}
                className="rounded-lg border px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Précédent
              </button>

              {firstPageNumber > 1 && (
                <>
                  <button type="button" onClick={() => setPage(1)} aria-label="Page 1"
                    className="rounded-lg border px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">1</button>
                  {firstPageNumber > 2 && <span className="px-1 text-gray-400">…</span>}
                </>
              )}

              {pageNumbers.map((number) => (
                <button
                  type="button"
                  key={number}
                  onClick={() => setPage(number)}
                  aria-label={`Page ${number}`}
                  aria-current={currentPage === number ? "page" : undefined}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    currentPage === number
                      ? "border-[#00A9DC] bg-[#00A9DC] text-white"
                      : "border-gray-200 text-gray-700 hover:bg-sky-50"
                  }`}
                >
                  {number}
                </button>
              ))}

              {firstPageNumber + pageNumbers.length - 1 < totalPages && (
                <>
                  {firstPageNumber + pageNumbers.length < totalPages && <span className="px-1 text-gray-400">…</span>}
                  <button type="button" onClick={() => setPage(totalPages)} aria-label={`Page ${totalPages}`}
                    className="rounded-lg border px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50">
                    {totalPages}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setPage((previous) => Math.min(totalPages, previous + 1))}
                disabled={currentPage === totalPages}
                className="rounded-lg border px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Suivant
              </button>
            </nav>
          )}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModal(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="spec-form-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 id="spec-form-title" className="text-xl font-semibold text-gray-900">{editing ? "Modifier la caractéristique" : "Nouvelle caractéristique"}</h3>
                <p className="mt-1 text-xs text-gray-500">Définissez le champ, puis ajoutez une ou plusieurs catégories et leurs sous-catégories.</p>
              </div>
              <button className="rounded-lg p-2 hover:bg-gray-100" type="button" onClick={() => setModal(false)} disabled={saving} aria-label="Fermer"><X size={20} /></button>
            </div>

            <form onSubmit={(e) => void submit(e)} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor="spec-libelle">Nom de la caractéristique *</label>
                  <input id="spec-libelle" className={inputClass} required maxLength={120} value={form.libelle}
                    onChange={(e) => setForm((p) => ({ ...p, libelle: e.target.value }))} placeholder="Ex. Autonomie de batterie" />
                </div>
                <div>
                  <label className={labelClass} htmlFor="spec-code">Code technique {editing ? "(non modifiable)" : "(facultatif)"}</label>
                  <input id="spec-code" className={`${inputClass} ${editing ? "bg-gray-50 text-gray-500" : ""}`} value={form.code} disabled={!!editing}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="Généré automatiquement" />
                </div>
                <div>
                  <label className={labelClass} htmlFor="spec-type">Type de valeur *</label>
                  <select id="spec-type" className={inputClass} value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as SpecType }))}>
                    {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="spec-unite">Unité (facultative)</label>
                  <input id="spec-unite" className={inputClass} maxLength={20} value={form.unite}
                    onChange={(e) => setForm((p) => ({ ...p, unite: e.target.value }))} placeholder="Go, GHz, pouces..." />
                </div>
                <div>
                  <label className={labelClass} htmlFor="spec-ordre">Ordre général d'affichage</label>
                  <input id="spec-ordre" type="number" className={inputClass} value={form.ordre}
                    onChange={(e) => setForm((p) => ({ ...p, ordre: e.target.value }))} />
                </div>
              </div>

              {form.type === "choice" && (
                <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
                  <label className={labelClass} htmlFor="spec-options">{editing ? "Ajouter de nouvelles options" : "Options possibles"}</label>
                  <textarea id="spec-options" rows={2} className={inputClass} value={form.nouvelles_options}
                    onChange={(e) => setForm((p) => ({ ...p, nouvelles_options: e.target.value }))}
                    placeholder="Ex. 8 Go, 16 Go, 32 Go (séparez par des virgules ou retours à la ligne)" />
                  {editing && !!editing.valeurs.length && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-semibold text-gray-700">Options déjà enregistrées</p>
                      <div className="flex flex-wrap gap-2">
                        {editing.valeurs.map((opt) => (
                          <span key={opt.id} className="inline-flex items-center gap-1 rounded-lg border bg-white px-2 py-1 text-xs text-gray-700">
                            {opt.valeur}
                            <button type="button" disabled={optionSaving !== null || saving} onClick={() => renameOption(opt)} className="ml-1 text-sky-700" aria-label={`Renommer ${opt.valeur}`}><Edit3 size={13} /></button>
                            <button type="button" disabled={optionSaving !== null || saving} onClick={() => deleteOption(opt)} className="text-rose-600" aria-label={`Supprimer ${opt.valeur}`}><Trash2 size={13} /></button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <fieldset className="rounded-xl border border-gray-200 p-4">
                <legend className="px-2 text-sm font-semibold text-gray-900">Association aux catégories</legend>
                <p className="mb-4 text-xs text-gray-500">
                  Une même caractéristique peut être utilisée par plusieurs catégories principales.
                  Pour chaque catégorie, coche uniquement les sous-catégories concernées.
                </p>

                <div className="space-y-4">
                  {form.associations.map((block, idx) => {
                    const selectedRoot = categories.find((c) => String(c.id) === block.categorie_id);
                    const alreadyLinked = existingRoot(block.categorie_id);
                    return (
                      <div key={block.uid} className="rounded-xl border border-sky-100 bg-sky-50/30 p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <h4 className="text-sm font-semibold text-gray-800">Catégorie {idx + 1}</h4>
                          {alreadyLinked ? (
                            <button type="button" onClick={() => detachRoot(block.categorie_id)} disabled={saving}
                              className="text-xs font-medium text-rose-700 underline underline-offset-2 disabled:opacity-50">
                              Dissocier cette catégorie
                            </button>
                          ) : (
                            <button type="button" onClick={() => removeNewAssociation(block.uid)} disabled={saving}
                              className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 disabled:opacity-50">
                              <Trash2 size={14} /> Retirer ce bloc
                            </button>
                          )}
                        </div>
                        <label className={labelClass} htmlFor={`spec-categorie-${block.uid}`}>Catégorie principale *</label>
                        <select id={`spec-categorie-${block.uid}`} className={inputClass} required
                          value={block.categorie_id} disabled={saving || alreadyLinked}
                          onChange={(e) => changeRoot(block.uid, e.target.value)}>
                          <option value="">— Choisir une catégorie —</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}
                              disabled={form.associations.some((b) => b.uid !== block.uid && b.categorie_id === String(c.id))}>
                              {c.nom}
                            </option>
                          ))}
                        </select>

                        {selectedRoot && (
                          <div className="mt-4">
                            <p className={labelClass}>Sous-catégories concernées</p>
                            {selectedRoot.sous_categories.length ? (
                              <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto rounded-lg border bg-white p-3 sm:grid-cols-2">
                                {selectedRoot.sous_categories.map((sub) => (
                                  <label key={sub.id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                                    <input type="checkbox" className="h-4 w-4 accent-[#00A9DC]"
                                      checked={block.sous_categorie_ids.includes(sub.id)} disabled={saving}
                                      onChange={(e) => toggleSubcategory(block.uid, sub.id, e.target.checked)} />
                                    {sub.nom}
                                  </label>
                                ))}
                              </div>
                            ) : <p className="text-xs text-gray-500">Aucune sous-catégorie disponible.</p>}
                            <p className="mt-2 text-xs text-gray-500">Sans sélection, association à la catégorie principale uniquement.</p>
                          </div>
                        )}

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelClass} htmlFor={`spec-niveau-${block.uid}`}>Enregistrer la valeur au niveau</label>
                            <select id={`spec-niveau-${block.uid}`} className={inputClass} value={block.niveau}
                              onChange={(e) => updateBlock(block.uid, { niveau: e.target.value as Niveau })}>
                              <option value="produit">Produit</option>
                              <option value="variante">Variante</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelClass} htmlFor={`spec-ordre-liaison-${block.uid}`}>Ordre dans la catégorie</label>
                            <input id={`spec-ordre-liaison-${block.uid}`} type="number" className={inputClass}
                              value={block.ordre_liaison}
                              onChange={(e) => updateBlock(block.uid, { ordre_liaison: e.target.value })} />
                          </div>
                        </div>
                        <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                          <input type="checkbox" className="h-4 w-4 accent-[#00A9DC]" checked={block.obligatoire}
                            onChange={(e) => updateBlock(block.uid, { obligatoire: e.target.checked })} />
                          Champ obligatoire pour cette catégorie
                        </label>
                      </div>
                    );
                  })}
                </div>

                <button type="button" onClick={addAssociation} disabled={saving || form.associations.length >= categories.length}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#00A9DC] px-4 py-2 text-sm font-semibold text-[#008db9] hover:bg-sky-50 disabled:opacity-50">
                  <Plus size={16} /> Ajouter une autre catégorie
                </button>

                <label className="mt-5 flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" className="h-4 w-4 accent-[#00A9DC]" checked={form.actif}
                    onChange={(e) => setForm((p) => ({ ...p, actif: e.target.checked }))} />
                  Caractéristique active
                </label>
                {editing && <p className="mt-3 text-xs text-gray-500">
                  Les autres associations restent conservées. Pour supprimer une association existante,
                  clique sur « Dissocier cette catégorie » : une confirmation sera demandée.
                </p>}
              </fieldset>

              {formError && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{formError}</div>}
              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setModal(false)} disabled={saving} className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Annuler</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#00A9DC] px-5 py-2 text-sm font-semibold text-white hover:bg-[#008db9] disabled:opacity-50">
                  {saving ? "Enregistrement..." : editing ? "Enregistrer les modifications" : "Créer la caractéristique"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Portail : toujours au-dessus du formulaire et hors du conteneur défilant. */}
      {actionDialog && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeActionDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="spec-action-title"
            aria-describedby="spec-action-description"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                closeActionDialog();
              }
            }}
            className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                  destructiveAction ? "bg-rose-50 text-rose-600" : "bg-sky-50 text-[#00A9DC]"
                }`}>
                  {destructiveAction ? <AlertTriangle size={22} /> : <Edit3 size={20} />}
                </span>
                <h3 id="spec-action-title" className="text-base font-semibold text-gray-900 sm:text-lg">
                  {actionTitle}
                </h3>
              </div>
              <button
                type="button"
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                disabled={actionLoading}
                onClick={closeActionDialog}
                aria-label="Fermer la fenêtre"
              >
                <X size={19} />
              </button>
            </div>

            <p id="spec-action-description" className="mt-4 text-sm leading-6 text-gray-600">
              {actionDescription}
            </p>

            {actionDialog.type === "rename-option" && (
              <div className="mt-4">
                <label className={labelClass} htmlFor="spec-action-option-value">Nouveau nom *</label>
                <input
                  id="spec-action-option-value"
                  type="text"
                  autoFocus
                  maxLength={120}
                  disabled={actionLoading}
                  value={actionValue}
                  onChange={(e) => {
                    setActionValue(e.target.value);
                    if (actionError) setActionError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void confirmActionDialog();
                    }
                  }}
                  className={inputClass}
                  placeholder="Ex. Accessoire gaming"
                />
              </div>
            )}

            {actionError && (
              <div role="alert" className="mt-4 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {actionError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeActionDialog}
                disabled={actionLoading}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void confirmActionDialog()}
                disabled={actionLoading}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  destructiveAction ? "bg-rose-600 hover:bg-rose-700" : "bg-[#00A9DC] hover:bg-[#008db9]"
                }`}
              >
                {actionLoading ? "Traitement..." : actionButtonLabel}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
