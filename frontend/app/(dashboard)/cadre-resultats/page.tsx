"use client"

import React, { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Plus,
  Save,
  Trash2,
  Target,
  LayoutList,
  Activity,
  Loader2,
  Pencil,
  ChevronDown,
  ChevronRight,
  RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"

// --- LISTES DÉROULANTES ---
const UNITES_MESURE = [
  { value: "Nombre",            label: "Nombre" },
  { value: "%",                 label: "% (Pourcentage)" },
  { value: "Binaire (OUI/NON)", label: "Binaire (OUI/NON)" },
  { value: "Taux",              label: "Taux" },
  { value: "FCFA",              label: "FCFA (Montant)" },
  { value: "Jours",             label: "Jours" },
  { value: "Mois",              label: "Mois" },
  { value: "Score",             label: "Score" },
  { value: "Autre",             label: "Autre" },
]

const VALEURS_BINAIRES = ["_", "NON", "OUI"]

// --- INTERFACES ---
interface Indicateur {
  id?: string
  intitule: string
  unite_mesure: string
  base_reference: string
  valeur_cible: string
  cible_t1: string
  cible_t2: string
  cible_t3: string
  cible_t4: string
  responsable_execution: string
}

interface ResultatAttendu {
  id?: string
  code: string
  intitule: string
  indicateurs: Indicateur[]
}

interface AxePrioritaire {
  id?: string
  code: string
  intitule: string
  resultats: ResultatAttendu[]
}

interface ObjectifSpecifique {
  id?: string
  code: string
  intitule: string
  departement_id: string
  axes: AxePrioritaire[]
}

interface Departement {
  id: string
  code: string
  nom: string
  plafond_alloue: number
  is_active: boolean
}

interface NoteCadrageActive {
  id: string
  exercice: number
  objectif_global: string
  statut: string
}

// --- HELPERS CODES AUTO ---
const genCodeObjectif = (idx: number) => `${idx + 1}`  // Juste le chiffre : 1, 2, 3...
const genCodeAxe = (oIdx: number, aIdx: number) => `${oIdx + 1}.${String.fromCharCode(65 + aIdx)}`  // 1.A, 1.B, 2.A, 2.B...
const genCodeResultat = (oIdx: number, rIdx: number) => `${oIdx + 1}.${rIdx + 1}`  // 1.1, 1.2, 1.3... (continu dans l'objectif)

// --- COMPOSANT CIBLE ADAPTABLE ---
function CibleInput({ value, unite, onChange, className }: {
  value: string; unite: string; onChange: (v: string) => void; className?: string
}) {
  if (unite === "Binaire (OUI/NON)") {
    return (
      <select
        className={`h-8 w-full rounded border border-slate-300 bg-white px-1 text-xs text-center ${className ?? ""}`}
        value={value} onChange={e => onChange(e.target.value)}
      >
        {VALEURS_BINAIRES.map(v => <option key={v} value={v}>{v}</option>)}
      </select>
    )
  }
  return (
    <Input
      value={value} onChange={e => onChange(e.target.value)}
      className={`h-8 text-xs text-center ${className ?? ""}`}
      placeholder="0"
    />
  )
}

// ============================================================
//  PAGE PRINCIPALE
// ============================================================
export default function CadreResultatsPage() {
  const [objectifs,         setObjectifs]         = useState<ObjectifSpecifique[]>([])
  const [departements,      setDepartements]      = useState<Departement[]>([])
  const [noteCadrageActive, setNoteCadrageActive] = useState<NoteCadrageActive | null>(null)
  const [loading,           setLoading]           = useState(true)
  const [saving,            setSaving]            = useState(false)
  const [expandedObjectifs, setExpandedObjectifs] = useState<Set<string>>(new Set())
  const [newObjectif,       setNewObjectif]       = useState<ObjectifSpecifique>({ code: "", intitule: "", departement_id: "", axes: [] })
  const [editingObjectif,   setEditingObjectif]   = useState<ObjectifSpecifique | null>(null)
  const [deleteDialog,      setDeleteDialog]      = useState<{ open: boolean; objectif: ObjectifSpecifique | null }>({ open: false, objectif: null })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // 1. Récupérer la note de cadrage active
      const noteActive = await apiClient.get<NoteCadrageActive>('/note-active')
      setNoteCadrageActive(noteActive)
      
      // 2. Charger les objectifs filtrés par cette note ET les départements
      const [objectifsData, departementsData] = await Promise.all([
        apiClient.get<ObjectifSpecifique[]>(`/cadre-resultats/objectifs?note_cadrage_id=${noteActive.id}`),
        apiClient.get<Departement[]>('/admin/departements'),
      ])
      setObjectifs(objectifsData)
      setDepartements(departementsData)
    } catch (error: any) {
      if (error.message?.includes('404') || error.message?.includes('Aucune campagne')) {
        toast.error("Aucune campagne active", { 
          description: "Veuillez d'abord créer une note de cadrage active dans la section Note de Cadrage." 
        })
      } else {
        toast.error("Impossible de charger les données")
      }
    }
    finally { setLoading(false) }
  }

  const loadObjectifs = async () => {
    if (!noteCadrageActive) return
    try {
      setObjectifs(await apiClient.get<ObjectifSpecifique[]>(`/cadre-resultats/objectifs?note_cadrage_id=${noteCadrageActive.id}`))
    } catch { toast.error("Impossible de charger les objectifs") }
  }

  const getDeptNom = (id: string) => departements.find(d => d.id === id)?.nom ?? id
  const getDeptCode = (id: string) => departements.find(d => d.id === id)?.code ?? id

  const toggleExpand = (id: string) => {
    const s = new Set(expandedObjectifs)
    s.has(id) ? s.delete(id) : s.add(id)
    setExpandedObjectifs(s)
  }

  const isEditing = editingObjectif !== null
  const currentForm = editingObjectif ?? newObjectif
  const currentObjIdx = isEditing ? objectifs.findIndex(o => o.id === editingObjectif?.id) : objectifs.length

  const updateForm = (field: keyof ObjectifSpecifique, value: any) =>
    isEditing ? setEditingObjectif({ ...editingObjectif!, [field]: value }) : setNewObjectif({ ...newObjectif, [field]: value })

  // -- Validation --
  const validate = (obj: ObjectifSpecifique): string | null => {
    if (!obj.intitule.trim())     return "L'intitulé de l'objectif est requis"
    if (!obj.departement_id)      return "Le département responsable est requis"
    if (obj.axes.length === 0)    return "Au moins un axe prioritaire est requis"
    for (const axe of obj.axes) {
      if (!axe.intitule.trim())                return "L'intitulé de l'axe est requis"
      if (axe.resultats.length === 0)          return `L'axe "${axe.code}" doit avoir au moins un résultat`
      for (const res of axe.resultats) {
        if (!res.intitule.trim())              return "L'intitulé du résultat est requis"
        if (res.indicateurs.length === 0)      return `Le résultat "${res.code}" doit avoir au moins un indicateur`
        for (const ind of res.indicateurs)
          if (!ind.intitule.trim())            return `Intitulé indicateur requis (résultat ${res.code})`
      }
    }
    return null
  }

  const handleCreate = async () => {
    if (!noteCadrageActive) {
      toast.error("Aucune campagne active", { description: "Impossible de créer un objectif sans campagne active." })
      return
    }
    
    // TOUJOURS utiliser le code généré (ne jamais envoyer de code vide)
    const generatedCode = genCodeObjectif(currentObjIdx)
    const objectifToCreate = {
      ...newObjectif,
      code: generatedCode  // Toujours utiliser le code généré
    }
    
    const err = validate(objectifToCreate); if (err) { toast.error("Validation", { description: err }); return }
    try {
      setSaving(true)
      // Injection silencieuse du note_cadrage_id
      const payload = { ...objectifToCreate, note_cadrage_id: noteCadrageActive.id }
      await apiClient.post('/cadre-resultats/objectifs', payload)
      toast.success("Objectif créé")
      setNewObjectif({ code: "", intitule: "", departement_id: "", axes: [] })
      await loadObjectifs()
    } catch (e) { toast.error("Erreur création", { description: e instanceof Error ? e.message : undefined }) }
    finally { setSaving(false) }
  }

  const handleUpdate = async () => {
    if (!editingObjectif?.id) return
    if (!noteCadrageActive) {
      toast.error("Aucune campagne active")
      return
    }
    
    // TOUJOURS utiliser le code généré (ne jamais envoyer de code vide)
    const generatedCode = genCodeObjectif(currentObjIdx)
    const objectifToUpdate = {
      ...editingObjectif,
      code: generatedCode  // Toujours utiliser le code généré
    }
    
    const err = validate(objectifToUpdate); if (err) { toast.error("Validation", { description: err }); return }
    try {
      setSaving(true)
      // Injection silencieuse du note_cadrage_id
      const payload = { ...objectifToUpdate, note_cadrage_id: noteCadrageActive.id }
      await apiClient.put(`/cadre-resultats/objectifs/${editingObjectif.id}`, payload)
      toast.success("Objectif mis à jour")
      setEditingObjectif(null)
      await loadObjectifs()
    } catch (e) { toast.error("Erreur modification", { description: e instanceof Error ? e.message : undefined }) }
    finally { setSaving(false) }
  }

  const handleDelete = async (obj: ObjectifSpecifique) => {
    if (!obj.id) return
    try {
      await apiClient.delete(`/cadre-resultats/objectifs/${obj.id}`)
      toast.success("Objectif supprimé")
      setDeleteDialog({ open: false, objectif: null })
      await loadObjectifs()
    } catch { toast.error("Erreur suppression") }
  }

  // -- Axes --
  const addAxe = () => {
    const idx = currentForm.axes.length
    updateForm("axes", [...currentForm.axes, { code: genCodeAxe(currentObjIdx, idx), intitule: "", resultats: [] }])
  }
  const updateAxe = (ai: number, field: keyof AxePrioritaire, value: any) => {
    const axes = [...currentForm.axes]; axes[ai] = { ...axes[ai], [field]: value }; updateForm("axes", axes)
  }
  const deleteAxe = (ai: number) => {
    const filtered = currentForm.axes.filter((_, i) => i !== ai)
    updateForm("axes", filtered.map((a, i) => ({ ...a, code: genCodeAxe(currentObjIdx, i) })))
  }

  // -- Résultats --
  const addResultat = (ai: number) => {
    const axes = [...currentForm.axes]
    // Calculer le nombre total de résultats dans TOUT l'objectif (pas juste dans cet axe)
    const totalResultats = axes.reduce((sum, axe) => sum + axe.resultats.length, 0)
    axes[ai].resultats.push({ code: genCodeResultat(currentObjIdx, totalResultats), intitule: "", indicateurs: [] })
    updateForm("axes", axes)
  }
  const updateResultat = (ai: number, ri: number, field: keyof ResultatAttendu, value: string) => {
    const axes = [...currentForm.axes]; axes[ai].resultats[ri] = { ...axes[ai].resultats[ri], [field]: value }; updateForm("axes", axes)
  }
  const deleteResultat = (ai: number, ri: number) => {
    const axes = [...currentForm.axes]
    axes[ai].resultats = axes[ai].resultats.filter((_, i) => i !== ri)
    // Recalculer tous les codes de résultats dans TOUT l'objectif
    let globalIndex = 0
    axes.forEach(axe => {
      axe.resultats.forEach(res => {
        res.code = genCodeResultat(currentObjIdx, globalIndex)
        globalIndex++
      })
    })
    updateForm("axes", axes)
  }

  // -- Indicateurs --
  const addIndicateur = (ai: number, ri: number) => {
    const axes = [...currentForm.axes]
    axes[ai].resultats[ri].indicateurs.push({
      intitule: "", unite_mesure: "Nombre", base_reference: "0", valeur_cible: "",
      cible_t1: "0", cible_t2: "0", cible_t3: "0", cible_t4: "0",
      responsable_execution: currentForm.departement_id,
    })
    updateForm("axes", axes)
  }
  const updateIndicateur = (ai: number, ri: number, ii: number, field: keyof Indicateur, value: string) => {
    const axes = [...currentForm.axes]
    const ind: Indicateur = { ...axes[ai].resultats[ri].indicateurs[ii], [field]: value }
    if (field === "unite_mesure" && value === "Binaire (OUI/NON)") {
      ind.base_reference = "NON"; ind.valeur_cible = "OUI"
      ind.cible_t1 = "_"; ind.cible_t2 = "_"; ind.cible_t3 = "_"; ind.cible_t4 = "_"
    }
    axes[ai].resultats[ri].indicateurs[ii] = ind
    updateForm("axes", axes)
  }
  const deleteIndicateur = (ai: number, ri: number, ii: number) => {
    const axes = [...currentForm.axes]
    axes[ai].resultats[ri].indicateurs = axes[ai].resultats[ri].indicateurs.filter((_, i) => i !== ii)
    updateForm("axes", axes)
  }

  const startEditing = (obj: ObjectifSpecifique) => {
    setEditingObjectif(obj)
    setTimeout(() => document.getElementById("form-objectif")?.scrollIntoView({ behavior: "smooth" }), 100)
  }

  // ============================================================
  //  LOADING STATE
  // ============================================================
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
        <p className="text-slate-500">Chargement des objectifs...</p>
      </div>
    </div>
  )

  // ============================================================
  //  RENDER
  // ============================================================
  return (
    <div className="max-w-screen-xl mx-auto space-y-8 pb-24 px-4">

      {/* EN-TÊTE */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Cadre de Résultats</h1>
        <p className="text-slate-500 mt-1 text-sm">Gérez les objectifs spécifiques, axes prioritaires, résultats attendus et indicateurs de performance</p>
      </div>

      {/* BANDEAU CAMPAGNE ACTIVE */}
      {noteCadrageActive && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-600 p-4 rounded-lg shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-blue-900">
                Campagne {noteCadrageActive.exercice} - {noteCadrageActive.statut}
              </h3>
              <p className="text-xs text-blue-700 mt-1">
                <strong>Objectif Global :</strong> {noteCadrageActive.objectif_global}
              </p>
              <p className="text-xs text-blue-600 mt-1 italic">
                Les objectifs créés ci-dessous seront automatiquement liés à cette campagne.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Message si aucune campagne active */}
      {!noteCadrageActive && !loading && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h3 className="text-sm font-semibold text-yellow-900">Aucune campagne active</h3>
              <p className="text-xs text-yellow-700 mt-1">
                Veuillez d'abord créer une note de cadrage active dans la section "Note de Cadrage" avant de définir les objectifs.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================
           TABLEAU D'AFFICHAGE DES OBJECTIFS ENREGISTRÉS
         ====================================================== */}
      {objectifs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="w-4 h-4 text-blue-600" />
              Objectifs Enregistrés ({objectifs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                {/* EN-TÊTES */}
                <thead>
                  <tr className="bg-slate-700 text-white text-xs">
                    <th className="w-8 p-2 border border-slate-600"></th>
                    <th className="p-2 text-left border border-slate-600 whitespace-nowrap w-20">Code</th>
                    <th className="p-2 text-left border border-slate-600 min-w-[200px]">Objectif Spécifique</th>
                    <th className="p-2 text-left border border-slate-600 w-28 whitespace-nowrap">Département</th>
                    <th className="p-2 text-center border border-slate-600 w-16">Axes</th>
                    <th className="p-2 text-center border border-slate-600 w-20">Résultats</th>
                    <th className="p-2 text-center border border-slate-600 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {objectifs.map((obj, objGlobalIdx) => (
                    <React.Fragment key={obj.id}>
                      {/* LIGNE OBJECTIF */}
                      <tr className="hover:bg-blue-50 transition-colors border-b border-slate-200">
                        <td className="p-2 border-r border-slate-200 text-center">
                          <button
                            onClick={() => toggleExpand(obj.id!)}
                            className="text-slate-400 hover:text-blue-600 transition-colors"
                          >
                            {expandedObjectifs.has(obj.id!) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="p-2 border-r border-slate-200">
                          <span className="font-mono font-bold text-blue-700 text-xs bg-blue-50 px-2 py-0.5 rounded">{obj.code}</span>
                        </td>
                        <td className="p-3 border-r border-slate-200 font-medium text-slate-800 leading-snug">{obj.intitule}</td>
                        <td className="p-2 border-r border-slate-200 text-center">
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">{getDeptCode(obj.departement_id)}</span>
                        </td>
                        <td className="p-2 border-r border-slate-200 text-center text-slate-600 font-medium">{obj.axes.length}</td>
                        <td className="p-2 border-r border-slate-200 text-center text-slate-600 font-medium">
                          {obj.axes.reduce((s, a) => s + a.resultats.length, 0)}
                        </td>
                        <td className="p-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => startEditing(obj)} className="p-1.5 rounded hover:bg-blue-100 text-blue-600 transition-colors" title="Modifier">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setDeleteDialog({ open: true, objectif: obj })} className="p-1.5 rounded hover:bg-red-100 text-red-500 transition-colors" title="Supprimer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* DÉTAIL EXPANDABLE */}
                      {expandedObjectifs.has(obj.id!) && (
                        <tr>
                          <td colSpan={7} className="p-0 bg-slate-50 border-b-2 border-slate-300">
                            <div className="p-4 space-y-5">
                              {obj.axes.map((axe, axeIdx) => (
                                <div key={axe.id ?? axeIdx}>
                                  {/* TITRE AXE */}
                                  <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-amber-50 border-l-4 border-amber-400 rounded-r">
                                    <LayoutList className="w-4 h-4 text-amber-600 flex-shrink-0" />
                                    <span className="font-bold text-amber-800 text-xs whitespace-nowrap">{axe.code}</span>
                                    <span className="text-slate-400 text-xs">—</span>
                                    <span className="text-slate-700 text-sm font-medium leading-snug">{axe.intitule}</span>
                                  </div>

                                  {/* TABLEAU RÉSULTATS + INDICATEURS */}
                                  <div className="ml-6 overflow-x-auto rounded border border-slate-200">
                                    <table className="w-full text-xs border-collapse">
                                      <thead>
                                        <tr className="bg-emerald-700 text-white">
                                          <th className="p-2 text-left border border-emerald-600 w-16 whitespace-nowrap">Code R.A</th>
                                          <th className="p-2 text-left border border-emerald-600 min-w-[180px]">Résultat Attendu</th>
                                          <th className="p-2 text-left border border-emerald-600 min-w-[200px]">Indicateur de Performance</th>
                                          <th className="p-2 text-center border border-emerald-600 w-24">Unité</th>
                                          <th className="p-2 text-center border border-emerald-600 w-16">Base</th>
                                          <th className="p-2 text-center border border-emerald-600 w-20 font-bold bg-blue-800">Cible {noteCadrageActive?.exercice ?? ''} </th>
                                          <th className="p-2 text-center border border-emerald-600 w-12">T1</th>
                                          <th className="p-2 text-center border border-emerald-600 w-12">T2</th>
                                          <th className="p-2 text-center border border-emerald-600 w-12">T3</th>
                                          <th className="p-2 text-center border border-emerald-600 w-12">T4</th>
                                          <th className="p-2 text-center border border-emerald-600 w-16">Resp.</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {axe.resultats.map((res, resIdx) => {
                                          const nbInd = Math.max(res.indicateurs.length, 1)
                                          return res.indicateurs.length === 0 ? (
                                            // Résultat sans indicateur
                                            <tr key={res.id ?? resIdx} className="border-b border-slate-200 bg-white">
                                              <td className="p-2 border-r border-slate-200 font-mono font-bold text-emerald-700 align-top whitespace-nowrap">{res.code}</td>
                                              <td className="p-2 border-r border-slate-200 text-slate-700 leading-snug align-top">{res.intitule}</td>
                                              <td colSpan={9} className="p-2 text-slate-400 italic text-center">Aucun indicateur</td>
                                            </tr>
                                          ) : res.indicateurs.map((ind, indIdx) => (
                                            <tr
                                              key={ind.id ?? indIdx}
                                              className={`border-b border-slate-200 ${indIdx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}`}
                                            >
                                              {/* Code R.A — rowspan sur les indicateurs */}
                                              {indIdx === 0 && (
                                                <td
                                                  rowSpan={nbInd}
                                                  className="p-2 border-r border-slate-200 font-mono font-bold text-emerald-700 align-top whitespace-nowrap bg-emerald-50"
                                                >
                                                  {res.code}
                                                </td>
                                              )}
                                              {/* Intitulé résultat — rowspan */}
                                              {indIdx === 0 && (
                                                <td
                                                  rowSpan={nbInd}
                                                  className="p-2 border-r border-slate-200 text-slate-700 leading-snug align-top font-medium bg-emerald-50/40"
                                                >
                                                  {res.intitule}
                                                </td>
                                              )}
                                              {/* Indicateur */}
                                              <td className="p-2 border-r border-slate-200 text-slate-700 leading-snug">{ind.intitule}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-500 whitespace-nowrap">{ind.unite_mesure}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-600">{ind.base_reference}</td>
                                              <td className="p-2 border-r border-slate-200 text-center font-bold text-blue-700 bg-blue-50">{ind.valeur_cible}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-600">{ind.cible_t1}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-600">{ind.cible_t2}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-600">{ind.cible_t3}</td>
                                              <td className="p-2 border-r border-slate-200 text-center text-slate-600">{ind.cible_t4}</td>
                                              <td className="p-2 text-center">
                                                <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">{ind.responsable_execution}</span>
                                              </td>
                                            </tr>
                                          ))
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ======================================================
           FORMULAIRE DE SAISIE
         ====================================================== */}
      <Card id="form-objectif" className="border-2 border-blue-200">
        <CardHeader className="bg-blue-50 pb-3">
          <CardTitle className="flex items-center justify-between text-base">
            <span className="flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              {isEditing ? "Modifier l'Objectif" : "Nouvel Objectif Spécifique"}
            </span>
            {isEditing && (
              <Button variant="outline" size="sm" onClick={() => setEditingObjectif(null)}>
                Annuler
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">

          {/* OBJECTIF */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-2 space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">
                Code <span className="text-slate-400 font-normal text-xs">(auto)</span>
              </label>
              <div className="flex gap-1">
                <Input
                  value={currentForm.code || genCodeObjectif(currentObjIdx)}
                  onChange={e => updateForm("code", e.target.value)}
                  className="font-mono h-9 text-sm bg-slate-50"
                />
                <Button variant="ghost" size="icon" className="h-9 w-9 text-slate-400 hover:text-blue-600"
                  onClick={() => updateForm("code", genCodeObjectif(currentObjIdx))} title="Régénérer">
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
            <div className="col-span-6 space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Intitulé <span className="text-red-500">*</span></label>
              <Textarea
                placeholder="Ex : Développer, valider et déployer les programmes de formations diplomantes..."
                value={currentForm.intitule}
                onChange={e => updateForm("intitule", e.target.value)}
                className="min-h-[72px] resize-y text-sm leading-relaxed"
              />
            </div>
            <div className="col-span-4 space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Département responsable <span className="text-red-500">*</span></label>
              <select
                className="flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={currentForm.departement_id}
                onChange={e => updateForm("departement_id", e.target.value)}
              >
                <option value="">— Sélectionner —</option>
                {departements.filter(d => d.is_active).map(d => (
                  <option key={d.id} value={d.id}>{d.code} — {d.nom}</option>
                ))}
              </select>
            </div>
          </div>

          {/* AXES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2 text-sm">
                <LayoutList className="w-4 h-4 text-amber-500" /> Axes Prioritaires
              </h3>
              <Button onClick={addAxe} size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50 h-8 text-xs">
                <Plus className="w-3.5 h-3.5 mr-1" /> Ajouter un Axe
              </Button>
            </div>

            {currentForm.axes.length === 0 && (
              <p className="text-sm text-slate-400 italic text-center py-6 border-2 border-dashed border-slate-200 rounded-lg">
                Aucun axe prioritaire. Cliquez sur « Ajouter un Axe » pour commencer.
              </p>
            )}

            {currentForm.axes.map((axe, ai) => (
              <div key={ai} className="border border-amber-200 rounded-lg overflow-hidden">
                {/* EN-TÊTE AXE */}
                <div className="bg-amber-50 p-3 border-b border-amber-200 flex items-start gap-3">
                  <div className="w-28 flex-shrink-0 space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">Code axe</label>
                    <div className="flex gap-0.5">
                      <Input value={axe.code} onChange={e => updateAxe(ai, "code", e.target.value)} className="h-8 text-xs font-mono" />
                      <Button variant="ghost" size="icon" className="h-8 w-7 text-slate-400 hover:text-amber-600"
                        onClick={() => updateAxe(ai, "code", genCodeAxe(currentObjIdx, ai))} title="Régénérer">
                        <RefreshCw className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600">Intitulé de l'axe <span className="text-red-400">*</span></label>
                    <Textarea
                      placeholder="Ex : Développer et déployer de nouvelles filières d'ingénieurs..."
                      value={axe.intitule}
                      onChange={e => updateAxe(ai, "intitule", e.target.value)}
                      className="min-h-[56px] resize-y text-xs bg-white"
                    />
                  </div>
                  <button onClick={() => deleteAxe(ai)} className="mt-5 p-1.5 rounded text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors flex-shrink-0" title="Supprimer cet axe">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* RÉSULTATS */}
                <div className="p-3 space-y-3 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" /> Résultats Attendus
                    </span>
                    <Button onClick={() => addResultat(ai)} size="sm" variant="outline"
                      className="h-7 text-[11px] border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                      <Plus className="w-3 h-3 mr-1" /> Ajouter un Résultat
                    </Button>
                  </div>

                  {axe.resultats.length === 0 && (
                    <p className="text-xs text-slate-400 italic text-center py-3 border border-dashed border-slate-200 rounded">Aucun résultat pour cet axe.</p>
                  )}

                  {axe.resultats.map((res, ri) => (
                    <div key={ri} className="border border-emerald-200 rounded-lg overflow-hidden">
                      {/* EN-TÊTE RÉSULTAT */}
                      <div className="bg-emerald-50 p-2.5 border-b border-emerald-200 flex items-start gap-3">
                        <div className="w-24 flex-shrink-0 space-y-1">
                          <label className="text-[10px] font-semibold text-slate-500">Code R.A</label>
                          <div className="flex gap-0.5">
                            <Input value={res.code} onChange={e => updateResultat(ai, ri, "code", e.target.value)} className="h-7 text-xs font-mono" />
                            <Button variant="ghost" size="icon" className="h-7 w-6 text-slate-400 hover:text-emerald-600"
                              onClick={() => updateResultat(ai, ri, "code", genCodeResultat(currentObjIdx, ri))} title="Régénérer">
                              <RefreshCw className="w-2.5 h-2.5" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex-1 space-y-1">
                          <label className="text-[10px] font-semibold text-slate-500">Intitulé du résultat attendu <span className="text-red-400">*</span></label>
                          <Textarea
                            placeholder="Ex : Deux filières d'ingénieurs prioritaires sont mises en place pour la rentrée 2026-2027..."
                            value={res.intitule}
                            onChange={e => updateResultat(ai, ri, "intitule", e.target.value)}
                            className="min-h-[48px] resize-y text-xs bg-white"
                          />
                        </div>
                        <button onClick={() => deleteResultat(ai, ri)} className="mt-4 p-1.5 rounded text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors flex-shrink-0" title="Supprimer ce résultat">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* INDICATEURS */}
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Indicateurs de Performance</span>
                          <Button onClick={() => addIndicateur(ai, ri)} size="sm" variant="outline"
                            className="h-6 text-[10px] px-2 text-blue-600 border-blue-200 hover:bg-blue-50">
                            <Plus className="w-2.5 h-2.5 mr-0.5" /> Indicateur
                          </Button>
                        </div>

                        {res.indicateurs.length === 0 && (
                          <p className="text-[11px] text-slate-400 italic text-center py-2 border border-dashed border-slate-200 rounded">Aucun indicateur.</p>
                        )}

                        {res.indicateurs.map((ind, ii) => (
                          <div key={ii} className="border border-slate-200 bg-slate-50 rounded-lg p-3 relative group space-y-2">
                            {/* Ligne 1 : Intitulé + Unité */}
                            <div className="grid grid-cols-12 gap-2">
                              <div className="col-span-8 space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Intitulé de l'indicateur <span className="text-red-400">*</span></label>
                                <Textarea
                                  placeholder="Ex : Nombre total d'étudiants inscrits..."
                                  value={ind.intitule}
                                  onChange={e => updateIndicateur(ai, ri, ii, "intitule", e.target.value)}
                                  className="min-h-[48px] resize-y text-xs"
                                />
                              </div>
                              <div className="col-span-4 space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Unité de mesure</label>
                                <select
                                  className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs focus:ring-1 focus:ring-blue-400"
                                  value={ind.unite_mesure}
                                  onChange={e => updateIndicateur(ai, ri, ii, "unite_mesure", e.target.value)}
                                >
                                  {UNITES_MESURE.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                                </select>
                              </div>
                            </div>

                            {/* Ligne 2 : Base / Cible / T1-T4 / Responsable */}
                            <div className="grid grid-cols-12 gap-2 items-end">
                              <div className="col-span-2 space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Base réf.</label>
                                <CibleInput
                                  value={ind.base_reference} unite={ind.unite_mesure}
                                  onChange={v => updateIndicateur(ai, ri, ii, "base_reference", v)}
                                />
                              </div>
                              <div className="col-span-2 space-y-1">
                                <label className="text-[10px] font-bold text-blue-700">Cible {noteCadrageActive?.exercice ?? ''}</label>
                                <CibleInput
                                  value={ind.valeur_cible} unite={ind.unite_mesure}
                                  onChange={v => updateIndicateur(ai, ri, ii, "valeur_cible", v)}
                                  className="border-blue-300 bg-blue-50 font-bold"
                                />
                              </div>
                              {(["cible_t1","cible_t2","cible_t3","cible_t4"] as const).map((f, ti) => (
                                <div key={f} className="col-span-1 space-y-1">
                                  <label className="text-[10px] font-semibold text-slate-500 block text-center">T{ti+1}</label>
                                  <CibleInput value={ind[f]} unite={ind.unite_mesure} onChange={v => updateIndicateur(ai, ri, ii, f, v)} />
                                </div>
                              ))}
                              <div className="col-span-4 space-y-1">
                                <label className="text-[10px] font-semibold text-slate-600">Responsable d'exécution</label>
                                <select
                                  className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs focus:ring-1 focus:ring-blue-400"
                                  value={ind.responsable_execution}
                                  onChange={e => updateIndicateur(ai, ri, ii, "responsable_execution", e.target.value)}
                                >
                                  <option value="">— Responsable —</option>
                                  {departements.filter(d => d.is_active).map(d => (
                                    <option key={d.id} value={d.code}>{d.code} — {d.nom}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Supprimer indicateur */}
                            <button
                              onClick={() => deleteIndicateur(ai, ri, ii)}
                              className="absolute top-2 right-2 p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                              title="Supprimer cet indicateur"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* ACTIONS */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            {isEditing && (
              <Button variant="outline" onClick={() => setEditingObjectif(null)}>Annuler</Button>
            )}
            <Button onClick={isEditing ? handleUpdate : handleCreate} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
              {saving
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sauvegarde...</>
                : <><Save className="w-4 h-4 mr-2" /> {isEditing ? "Mettre à jour" : "Sauvegarder l'Objectif"}</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* DIALOGUE SUPPRESSION */}
      <AlertDialog open={deleteDialog.open} onOpenChange={open => setDeleteDialog({ open, objectif: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer l'objectif <strong>{deleteDialog.objectif?.code}</strong> ?
              Cette action est définitive et supprimera tous les axes, résultats et indicateurs liés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteDialog.objectif && handleDelete(deleteDialog.objectif)} className="bg-red-600 hover:bg-red-700">
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}