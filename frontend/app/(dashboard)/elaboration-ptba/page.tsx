"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Search,
  Bell,
  MoreHorizontal,
  FolderOpen,
  FileText,
  Sparkles,
  Wallet,
  AlertCircle,
  Minimize2,
  Target,
  Award,
  Zap,
  Lock,
  Check,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Types for the strict PTBA hierarchy
type ItemType = "objectif" | "resultat" | "action" | "activite" | "tache"

interface TreeItem {
  id: string
  code: string
  type: ItemType
  label: string
  rubrique?: string
  budget: number
  children?: TreeItem[]
  expanded?: boolean
  readOnly?: boolean
}

// Full PTBA hierarchy data
const initialTreeData: TreeItem[] = [
  {
    id: "os1",
    code: "OS1",
    type: "objectif",
    label: "Renforcer la gouvernance et la gestion des finances publiques",
    budget: 442500000,
    expanded: true,
    readOnly: true,
    children: [
      {
        id: "r1",
        code: "R1.1",
        type: "resultat",
        label: "Les capacités des agents publics en matière de gestion budgétaire sont améliorées",
        budget: 442500000,
        expanded: true,
        readOnly: true,
        children: [
          {
            id: "a1",
            code: "1.1.1",
            type: "action",
            label: "Renforcement des capacités institutionnelles",
            budget: 165500000,
            expanded: true,
            children: [
              {
                id: "act1",
                code: "1.1.1.1",
                type: "activite",
                label: "Formation des cadres en planification budgétaire",
                budget: 65500000,
                expanded: true,
                children: [
                  {
                    id: "t1",
                    code: "",
                    type: "tache",
                    label: "Organisation de 3 sessions de formation",
                    rubrique: "Services",
                    budget: 45000000,
                  },
                  {
                    id: "t2",
                    code: "",
                    type: "tache",
                    label: "Acquisition de matériel pédagogique",
                    rubrique: "Fournitures",
                    budget: 12500000,
                  },
                  {
                    id: "t3",
                    code: "",
                    type: "tache",
                    label: "Location de salles de formation",
                    rubrique: "Services",
                    budget: 8000000,
                  },
                ],
              },
              {
                id: "act2",
                code: "1.1.1.2",
                type: "activite",
                label: "Mise en place du système de suivi-évaluation",
                budget: 100000000,
                expanded: true,
                children: [
                  {
                    id: "t4",
                    code: "",
                    type: "tache",
                    label: "Développement de la plateforme S&E",
                    rubrique: "Services",
                    budget: 85000000,
                  },
                  {
                    id: "t5",
                    code: "",
                    type: "tache",
                    label: "Formation des utilisateurs",
                    rubrique: "Services",
                    budget: 15000000,
                  },
                ],
              },
            ],
          },
          {
            id: "a2",
            code: "1.1.2",
            type: "action",
            label: "Amélioration de la gestion financière",
            budget: 277000000,
            expanded: false,
            children: [
              {
                id: "act3",
                code: "1.1.2.1",
                type: "activite",
                label: "Modernisation du système comptable",
                budget: 180000000,
                expanded: false,
                children: [
                  {
                    id: "t6",
                    code: "",
                    type: "tache",
                    label: "Acquisition du logiciel comptable",
                    rubrique: "Équipements",
                    budget: 120000000,
                  },
                  {
                    id: "t7",
                    code: "",
                    type: "tache",
                    label: "Formation des comptables",
                    rubrique: "Services",
                    budget: 60000000,
                  },
                ],
              },
              {
                id: "act4",
                code: "1.1.2.2",
                type: "activite",
                label: "Audit des processus financiers",
                budget: 97000000,
                expanded: false,
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
]

const mercurialePrices = [
  { designation: "Formation professionnelle (jour/personne)", price: "75,000 FCFA", match: 95 },
  { designation: "Location salle de conférence (jour)", price: "150,000 FCFA", match: 88 },
  { designation: "Matériel pédagogique (lot)", price: "250,000 FCFA", match: 72 },
]

function formatBudget(amount: number): string {
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1) + "M FCFA"
  }
  return amount.toLocaleString("fr-FR") + " FCFA"
}

function calculateTotalBudget(items: TreeItem[]): number {
  return items.reduce((sum, item) => {
    if (item.type === "objectif") return sum + item.budget
    return sum
  }, 0)
}

// Spinning Logo Component
function SpinningLogo() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="w-16 h-16 bg-gold rounded-xl flex items-center justify-center animate-spin" style={{ animationDuration: '2s' }}>
            <svg viewBox="0 0 24 24" className="w-10 h-10 text-navy" fill="currentColor">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="absolute inset-0 w-16 h-16 border-4 border-gold/30 rounded-xl animate-ping" />
        </div>
        <p className="text-sm font-medium text-navy animate-pulse">Chargement...</p>
      </div>
    </div>
  )
}

export default function ElaborationPTBAPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [treeData, setTreeData] = useState<TreeItem[]>(initialTreeData)
  const [taskPanelOpen, setTaskPanelOpen] = useState(false)
  const [selectedParent, setSelectedParent] = useState<TreeItem | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  
  // Inline editing states
  const [editingInlineAction, setEditingInlineAction] = useState<string | null>(null)
  const [editingInlineActivite, setEditingInlineActivite] = useState<string | null>(null)
  const [inlineActionLabel, setInlineActionLabel] = useState("")
  const [inlineActionBudget, setInlineActionBudget] = useState("")
  const [inlineActiviteLabel, setInlineActiviteLabel] = useState("")
  const [inlineActiviteBudget, setInlineActiviteBudget] = useState("")
  
  const [newTask, setNewTask] = useState({
    description: "",
    rubrique: "",
    budget: "",
  })

  const totalBudget = calculateTotalBudget(treeData)

  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1500)
    return () => clearTimeout(timer)
  }, [])

  const toggleExpand = (id: string) => {
    const updateExpanded = (items: TreeItem[]): TreeItem[] => {
      return items.map(item => {
        if (item.id === id) {
          return { ...item, expanded: !item.expanded }
        }
        if (item.children) {
          return { ...item, children: updateExpanded(item.children) }
        }
        return item
      })
    }
    setTreeData(updateExpanded(treeData))
  }

  const collapseAll = () => {
    const collapse = (items: TreeItem[]): TreeItem[] => {
      return items.map(item => ({
        ...item,
        expanded: item.type === "objectif" || item.type === "resultat" ? true : false,
        children: item.children ? collapse(item.children) : undefined,
      }))
    }
    setTreeData(collapse(treeData))
  }

  const openTaskPanel = (parent: TreeItem) => {
    setSelectedParent(parent)
    setTaskPanelOpen(true)
    setNewTask({ description: "", rubrique: "", budget: "" })
  }

  // Start inline editing for new Action under a Résultat
  const startInlineAction = (parentId: string) => {
    setEditingInlineAction(parentId)
    setInlineActionLabel("")
    setInlineActionBudget("")
  }

  // Start inline editing for new Activité under an Action
  const startInlineActivite = (parentId: string) => {
    setEditingInlineActivite(parentId)
    setInlineActiviteLabel("")
    setInlineActiviteBudget("")
  }

  // Cancel inline editing
  const cancelInlineAction = () => {
    setEditingInlineAction(null)
    setInlineActionLabel("")
    setInlineActionBudget("")
  }

  const cancelInlineActivite = () => {
    setEditingInlineActivite(null)
    setInlineActiviteLabel("")
    setInlineActiviteBudget("")
  }

  // Save inline Action
  const saveInlineAction = (parentId: string) => {
    if (!inlineActionLabel.trim()) return
    
    const addAction = (items: TreeItem[]): TreeItem[] => {
      return items.map(item => {
        if (item.id === parentId && item.children) {
          const actionCount = item.children.filter(c => c.type === "action").length
          const newAction: TreeItem = {
            id: `action-${Date.now()}`,
            code: `${item.code.replace("R", "")}.${actionCount + 1}`,
            type: "action",
            label: inlineActionLabel,
            budget: parseInt(inlineActionBudget.replace(/\D/g, "")) || 0,
            expanded: true,
            children: [],
          }
          return { ...item, children: [...item.children, newAction] }
        }
        if (item.children) {
          return { ...item, children: addAction(item.children) }
        }
        return item
      })
    }
    
    setTreeData(addAction(treeData))
    cancelInlineAction()
  }

  // Save inline Activité
  const saveInlineActivite = (parentId: string) => {
    if (!inlineActiviteLabel.trim()) return
    
    const addActivite = (items: TreeItem[]): TreeItem[] => {
      return items.map(item => {
        if (item.id === parentId && item.children) {
          const activiteCount = item.children.filter(c => c.type === "activite").length
          const newActivite: TreeItem = {
            id: `activite-${Date.now()}`,
            code: `${item.code}.${activiteCount + 1}`,
            type: "activite",
            label: inlineActiviteLabel,
            budget: parseInt(inlineActiviteBudget.replace(/\D/g, "")) || 0,
            expanded: true,
            children: [],
          }
          return { ...item, children: [...item.children, newActivite] }
        }
        if (item.children) {
          return { ...item, children: addActivite(item.children) }
        }
        return item
      })
    }
    
    setTreeData(addActivite(treeData))
    cancelInlineActivite()
  }

  const getRubriqueBadgeColor = (rubrique: string) => {
    switch (rubrique) {
      case "Services":
        return "bg-teal-100 text-teal-700 border-teal-200"
      case "Fournitures":
        return "bg-cyan-100 text-cyan-700 border-cyan-200"
      case "Équipements":
        return "bg-blue-100 text-blue-700 border-blue-200"
      case "Travaux":
        return "bg-amber-100 text-amber-700 border-amber-200"
      default:
        return "bg-gray-100 text-gray-700 border-gray-200"
    }
  }

  const getTypeIcon = (type: ItemType) => {
    switch (type) {
      case "objectif":
        return <Target className="w-4 h-4 text-navy" />
      case "resultat":
        return <Award className="w-4 h-4 text-gold" />
      case "action":
        return <Zap className="w-4 h-4 text-navy" />
      case "activite":
        return <FolderOpen className="w-4 h-4 text-muted-foreground" />
      case "tache":
        return <FileText className="w-4 h-4 text-muted-foreground" />
    }
  }

  const getTypeLabel = (type: ItemType) => {
    switch (type) {
      case "objectif":
        return "Objectif Spécifique"
      case "resultat":
        return "Résultat"
      case "action":
        return "Action"
      case "activite":
        return "Activité"
      case "tache":
        return "Tâche"
    }
  }

  const getRowStyles = (type: ItemType, readOnly?: boolean) => {
    if (readOnly) {
      return "bg-slate-50 border-l-4 border-l-slate-300"
    }
    switch (type) {
      case "objectif":
        return "bg-navy/5 border-l-4 border-l-navy"
      case "resultat":
        return "bg-gold/5 border-l-4 border-l-gold"
      case "action":
        return "bg-card hover:bg-secondary/30"
      case "activite":
        return "bg-card hover:bg-secondary/30"
      case "tache":
        return "bg-card hover:bg-secondary/30"
      default:
        return "bg-card"
    }
  }

  // Render inline add row for Action
  const renderInlineActionRow = (parentId: string, level: number) => {
    const indentPx = (level + 1) * 20
    
    return (
      <div
        className="grid grid-cols-[160px_1fr_140px_150px_140px] items-center py-3 px-4 border-b border-border bg-emerald-50/50 border-l-4 border-l-emerald-400"
      >
        <div className="flex items-center gap-2" style={{ paddingLeft: `${indentPx}px` }}>
          <span className="w-6 h-6" />
          <Badge variant="outline" className="font-mono text-xs bg-emerald-100 text-emerald-700 border-emerald-300">
            Nouveau
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-600" />
          <Input
            value={inlineActionLabel}
            onChange={(e) => setInlineActionLabel(e.target.value)}
            placeholder="Intitulé de l'action..."
            className="h-8 text-sm flex-1 max-w-md bg-white"
            autoFocus
          />
        </div>
        <div />
        <div className="flex justify-end">
          <Input
            value={inlineActionBudget}
            onChange={(e) => setInlineActionBudget(e.target.value)}
            placeholder="Budget"
            className="h-8 text-sm w-28 text-right bg-white"
          />
        </div>
        <div className="flex items-center justify-end gap-1">
          <Button
            size="sm"
            onClick={() => saveInlineAction(parentId)}
            className="h-7 w-7 p-0 bg-emerald-600 hover:bg-emerald-700"
          >
            <Check className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={cancelInlineAction}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    )
  }

  // Render inline add row for Activité
  const renderInlineActiviteRow = (parentId: string, level: number) => {
    const indentPx = (level + 1) * 20
    
    return (
      <div
        className="grid grid-cols-[160px_1fr_140px_150px_140px] items-center py-3 px-4 border-b border-border bg-blue-50/50 border-l-4 border-l-blue-400"
      >
        <div className="flex items-center gap-2" style={{ paddingLeft: `${indentPx}px` }}>
          <span className="w-6 h-6" />
          <Badge variant="outline" className="font-mono text-xs bg-blue-100 text-blue-700 border-blue-300">
            Nouveau
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <FolderOpen className="w-4 h-4 text-blue-600" />
          <Input
            value={inlineActiviteLabel}
            onChange={(e) => setInlineActiviteLabel(e.target.value)}
            placeholder="Intitulé de l'activité..."
            className="h-8 text-sm flex-1 max-w-md bg-white"
            autoFocus
          />
        </div>
        <div />
        <div className="flex justify-end">
          <Input
            value={inlineActiviteBudget}
            onChange={(e) => setInlineActiviteBudget(e.target.value)}
            placeholder="Budget"
            className="h-8 text-sm w-28 text-right bg-white"
          />
        </div>
        <div className="flex items-center justify-end gap-1">
          <Button
            size="sm"
            onClick={() => saveInlineActivite(parentId)}
            className="h-7 w-7 p-0 bg-blue-600 hover:bg-blue-700"
          >
            <Check className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={cancelInlineActivite}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    )
  }

  const renderTreeItem = (item: TreeItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0
    const isObjectif = item.type === "objectif"
    const isResultat = item.type === "resultat"
    const isAction = item.type === "action"
    const isActivite = item.type === "activite"
    const isTache = item.type === "tache"
    const isReadOnly = item.readOnly

    const indentPx = level * 20

    return (
      <div key={item.id}>
        <div
          className={cn(
            "grid grid-cols-[160px_1fr_140px_150px_140px] items-center py-3.5 px-4 border-b border-border transition-colors group",
            getRowStyles(item.type, isReadOnly)
          )}
        >
          {/* Code Column */}
          <div className="flex items-center gap-2" style={{ paddingLeft: `${indentPx}px` }}>
            {(hasChildren || isActivite || isAction) && !isTache ? (
              <button
                onClick={() => toggleExpand(item.id)}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-secondary transition-colors"
              >
                {item.expanded ? (
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                )}
              </button>
            ) : (
              <span className="w-6 h-6 flex items-center justify-center text-muted-foreground">
                {isTache && "•"}
              </span>
            )}
            {item.code && (
              <Badge
                variant="outline"
                className={cn(
                  "font-mono text-xs px-2.5 py-1",
                  isObjectif && "bg-navy text-white border-navy",
                  isResultat && "bg-gold/20 text-gold border-gold/30",
                  isAction && "bg-slate-800 text-white border-slate-800",
                  isActivite && "bg-muted text-muted-foreground border-border"
                )}
              >
                {item.code}
              </Badge>
            )}
            {isReadOnly && (
              <Lock className="w-3.5 h-3.5 text-muted-foreground ml-1" />
            )}
          </div>

          {/* Intitulé Column */}
          <div className="flex items-center gap-3">
            {getTypeIcon(item.type)}
            <div className="flex flex-col">
              {(isObjectif || isResultat) && (
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  {getTypeLabel(item.type)}
                </span>
              )}
              <span
                className={cn(
                  "text-sm leading-snug",
                  isObjectif && "font-bold text-navy",
                  isResultat && "font-semibold text-navy",
                  isAction && "font-semibold text-foreground",
                  isActivite && "text-foreground",
                  isTache && "text-muted-foreground"
                )}
              >
                {item.label}
              </span>
            </div>
          </div>

          {/* Rubrique Column */}
          <div>
            {item.rubrique && (
              <Badge
                variant="outline"
                className={cn("text-xs font-medium", getRubriqueBadgeColor(item.rubrique))}
              >
                {item.rubrique}
              </Badge>
            )}
          </div>

          {/* Budget Column */}
          <div className="text-right">
            <span
              className={cn(
                "font-medium tabular-nums",
                isObjectif && "text-navy font-bold",
                isResultat && "text-navy font-semibold",
                isAction && "text-navy font-semibold",
                isActivite && "text-foreground",
                isTache && "text-muted-foreground"
              )}
            >
              {formatBudget(item.budget)}
            </span>
          </div>

          {/* Actions Column */}
          <div className="flex items-center justify-end gap-2">
            {/* + Action button on Résultat rows - subtle inline */}
            {isResultat && editingInlineAction !== item.id && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => startInlineAction(item.id)}
                className="h-7 text-xs text-navy/60 hover:text-navy hover:bg-navy/5 opacity-0 group-hover:opacity-100 transition-all"
              >
                <Plus className="w-3 h-3 mr-1" />
                Action
              </Button>
            )}

            {/* + Activité button on Action rows - subtle inline */}
            {isAction && editingInlineActivite !== item.id && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => startInlineActivite(item.id)}
                className="h-7 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary opacity-0 group-hover:opacity-100 transition-all"
              >
                <Plus className="w-3 h-3 mr-1" />
                Activité
              </Button>
            )}

            {/* HIGHLY PROMINENT + Tâche button on Activité rows */}
            {isActivite && (
              <Button
                size="sm"
                onClick={() => openTaskPanel(item)}
                className="h-9 px-5 text-sm font-bold bg-gradient-to-r from-gold to-amber-500 hover:from-gold/90 hover:to-amber-500/90 text-white shadow-lg shadow-gold/30 transition-all hover:shadow-xl hover:shadow-gold/40 hover:scale-105 border-2 border-gold/20 rounded-lg"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tâche
              </Button>
            )}

            {/* More options (not for read-only) */}
            {!isReadOnly && !isActivite && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-navy opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Inline Action Row */}
        {isResultat && editingInlineAction === item.id && item.expanded && renderInlineActionRow(item.id, level)}

        {/* Inline Activité Row */}
        {isAction && editingInlineActivite === item.id && item.expanded && renderInlineActiviteRow(item.id, level)}

        {/* Children */}
        {item.expanded && item.children && (
          <div>{item.children.map((child) => renderTreeItem(child, level + 1))}</div>
        )}
      </div>
    )
  }

  if (isLoading) {
    return <SpinningLogo />
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span>SMART PTBA</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-foreground">Élaboration PTBA</span>
          </div>
          <h1 className="text-2xl font-bold text-navy">Élaboration PTBA</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-gold rounded-full" />
          </Button>
        </div>
      </div>

      {/* Subtitle & Actions */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground">
            Structurez vos actions, activités et tâches pour le PTBA 2026.
          </p>
          <p className="text-sm mt-1">
            Budget total planifié: <span className="font-bold text-navy">{formatBudget(totalBudget)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={collapseAll}>
            <Minimize2 className="w-4 h-4 mr-2" />
            Tout réduire
          </Button>
          <Button className="bg-navy hover:bg-navy/90">
            <Plus className="w-4 h-4 mr-2" />
            Nouvelle Action
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-navy" />
          <span>Objectif Spécifique</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-gold" />
          <span>Résultat</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-slate-800" />
          <span>Action</span>
        </div>
        <div className="flex items-center gap-2">
          <Lock className="w-3 h-3" />
          <span>Pré-rempli (lecture seule)</span>
        </div>
      </div>

      {/* Tree Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
        {/* Table Header */}
        <div className="grid grid-cols-[160px_1fr_140px_150px_140px] items-center py-3 px-4 border-b border-border bg-slate-100">
          <span className="text-xs font-semibold text-navy uppercase tracking-wider">Code</span>
          <span className="text-xs font-semibold text-navy uppercase tracking-wider">Intitulé</span>
          <span className="text-xs font-semibold text-navy uppercase tracking-wider">Rubrique</span>
          <span className="text-xs font-semibold text-navy uppercase tracking-wider text-right">Budget (FCFA)</span>
          <span className="text-xs font-semibold text-navy uppercase tracking-wider text-right">Actions</span>
        </div>

        {/* Tree Items */}
        <div>{treeData.map((item) => renderTreeItem(item))}</div>
      </div>

      {/* Task Creation Panel - Slides from RIGHT */}
      <Sheet open={taskPanelOpen} onOpenChange={setTaskPanelOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-navy flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold to-amber-500 flex items-center justify-center shadow-lg shadow-gold/30">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="block">Ajouter une Tâche</span>
                <span className="text-xs font-normal text-muted-foreground">Remplissez les détails de la tâche</span>
              </div>
            </SheetTitle>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Parent Info */}
            {selectedParent && (
              <div className="p-4 bg-secondary rounded-xl border border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Activité parente</p>
                <p className="text-sm font-semibold text-navy mt-2">{selectedParent.label}</p>
                <Badge variant="outline" className="mt-3 font-mono text-xs bg-muted">
                  {selectedParent.code}
                </Badge>
              </div>
            )}

            {/* Form */}
            <div className="space-y-5">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-navy">Description de la tâche</Label>
                <Textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Décrivez la tâche à réaliser..."
                  className="min-h-28 resize-none"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-navy">Rubrique Budgétaire</Label>
                <Select
                  value={newTask.rubrique}
                  onValueChange={(value) => setNewTask({ ...newTask, rubrique: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une rubrique" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Services">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                        Services
                      </div>
                    </SelectItem>
                    <SelectItem value="Fournitures">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                        Fournitures
                      </div>
                    </SelectItem>
                    <SelectItem value="Équipements">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                        Équipements
                      </div>
                    </SelectItem>
                    <SelectItem value="Travaux">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        Travaux
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-navy">Budget Estimé</Label>
                <div className="relative">
                  <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={newTask.budget}
                    onChange={(e) => setNewTask({ ...newTask, budget: e.target.value })}
                    placeholder="Ex: 5,000,000 FCFA"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {/* AI Suggestions */}
            <div className="p-4 bg-gold/5 border border-gold/20 rounded-xl space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold" />
                <span className="text-sm font-semibold text-navy">Prix suggérés (Mercuriale)</span>
              </div>
              <div className="space-y-2">
                {mercurialePrices.map((price, index) => (
                  <button
                    key={index}
                    onClick={() => setNewTask({ ...newTask, budget: price.price })}
                    className="w-full flex items-center justify-between p-3 bg-card rounded-lg hover:bg-secondary/50 transition-colors text-left border border-border hover:border-gold/30"
                  >
                    <div>
                      <p className="text-sm font-medium text-navy">{price.designation}</p>
                      <p className="text-sm text-gold font-semibold">{price.price}</p>
                    </div>
                    <Badge variant="outline" className="text-xs bg-gold/10 text-gold border-gold/20">
                      {price.match}% match
                    </Badge>
                  </button>
                ))}
              </div>
              <div className="flex items-start gap-2 p-3 bg-card rounded-lg text-xs text-muted-foreground border border-border">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gold" />
                <span>Les prix suggérés sont basés sur la Mercuriale 2024 en vigueur.</span>
              </div>
            </div>

            {/* Submit */}
            <Button
              onClick={() => setTaskPanelOpen(false)}
              className="w-full h-12 bg-gradient-to-r from-gold to-amber-500 hover:from-gold/90 hover:to-amber-500/90 text-white font-semibold shadow-lg shadow-gold/30 text-base"
            >
              <Plus className="w-5 h-5 mr-2" />
              Ajouter la Tâche
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
