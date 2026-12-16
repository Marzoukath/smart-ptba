"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  FileText,
  Download,
  Eye,
  Search,
  Calendar,
  Building2,
  X,
  BarChart3,
  Table2,
  FileSpreadsheet,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Document {
  id: number
  title: string
  type: "ptba-global" | "ptba-dept" | "ppm" | "cadre-resultat"
  department?: string
  date: string
  status: "available" | "unavailable"
  icon: typeof FileText
}

const documents: Document[] = [
  {
    id: 1,
    title: "PTBA Global 2025",
    type: "ptba-global",
    date: "15 Mars 2025",
    status: "available",
    icon: FileText,
  },
  {
    id: 2,
    title: "PTBA Direction Technique",
    type: "ptba-dept",
    department: "Direction Technique",
    date: "12 Mars 2025",
    status: "available",
    icon: Building2,
  },
  {
    id: 3,
    title: "PTBA Ressources Humaines",
    type: "ptba-dept",
    department: "Ressources Humaines",
    date: "10 Mars 2025",
    status: "available",
    icon: Building2,
  },
  {
    id: 4,
    title: "Plan de Passation des Marchés 2025",
    type: "ppm",
    date: "En cours",
    status: "unavailable",
    icon: FileSpreadsheet,
  },
  {
    id: 5,
    title: "Cadre de Résultats 2025",
    type: "cadre-resultat",
    date: "08 Mars 2025",
    status: "available",
    icon: Table2,
  },
  {
    id: 6,
    title: "PTBA Finance",
    type: "ptba-dept",
    department: "Finance",
    date: "En attente",
    status: "unavailable",
    icon: Building2,
  },
  {
    id: 7,
    title: "Rapport d'Exécution Q4 2024",
    type: "ptba-global",
    date: "05 Jan 2025",
    status: "available",
    icon: BarChart3,
  },
  {
    id: 8,
    title: "PTBA Informatique",
    type: "ptba-dept",
    department: "Informatique",
    date: "En cours",
    status: "unavailable",
    icon: Building2,
  },
]

const typeLabels = {
  "ptba-global": "PTBA Global",
  "ptba-dept": "PTBA Département",
  ppm: "PPM",
  "cadre-resultat": "Cadre de Résultat",
}

const typeColors = {
  "ptba-global": "bg-navy/10 text-navy",
  "ptba-dept": "bg-gold/10 text-gold",
  ppm: "bg-blue-100 text-blue-800",
  "cadre-resultat": "bg-green-100 text-green-800",
}

export default function DocumentsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null)
  const [filter, setFilter] = useState<string>("all")

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.department?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filter === "all" || doc.type === filter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Centre de Téléchargements</h1>
        <p className="text-muted-foreground mt-1">
          Accédez à tous les documents budgétaires
        </p>
      </div>

      {/* Filters */}
      <Card className="border border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un document..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 flex-wrap">
              {[
                { value: "all", label: "Tous" },
                { value: "ptba-global", label: "PTBA Global" },
                { value: "ptba-dept", label: "Départements" },
                { value: "ppm", label: "PPM" },
                { value: "cadre-resultat", label: "Cadre" },
              ].map((item) => (
                <Button
                  key={item.value}
                  variant={filter === item.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    filter === item.value && "bg-navy hover:bg-navy/90"
                  )}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredDocuments.map((doc) => (
          <Card
            key={doc.id}
            className={cn(
              "border border-border shadow-sm transition-all duration-200",
              doc.status === "unavailable" && "opacity-50"
            )}
          >
            <CardContent className="p-5">
              {/* Icon & Badge */}
              <div className="flex items-start justify-between mb-4">
                <div
                  className={cn(
                    "w-12 h-12 rounded-lg flex items-center justify-center",
                    doc.status === "available" ? "bg-secondary" : "bg-muted"
                  )}
                >
                  <doc.icon
                    className={cn(
                      "w-6 h-6",
                      doc.status === "available" ? "text-navy" : "text-muted-foreground"
                    )}
                  />
                </div>
                <Badge variant="secondary" className={typeColors[doc.type]}>
                  {typeLabels[doc.type]}
                </Badge>
              </div>

              {/* Title */}
              <h3 className="font-semibold text-navy mb-1 line-clamp-2">{doc.title}</h3>

              {/* Department */}
              {doc.department && (
                <p className="text-sm text-muted-foreground mb-2">{doc.department}</p>
              )}

              {/* Date */}
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
                <Calendar className="w-3.5 h-3.5" />
                <span>{doc.date}</span>
              </div>

              {/* Actions */}
              {doc.status === "available" ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    <Eye className="w-4 h-4 mr-1.5" />
                    Aperçu
                  </Button>
                  <Button size="sm" className="flex-1 bg-navy hover:bg-navy/90">
                    <Download className="w-4 h-4 mr-1.5" />
                    Télécharger
                  </Button>
                </div>
              ) : (
                <Badge variant="outline" className="w-full justify-center py-2 text-muted-foreground">
                  Non disponible
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Preview Modal */}
      <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
        <DialogContent className="max-w-4xl h-[80vh] p-0 overflow-hidden bg-white/95 backdrop-blur-xl border border-border shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-navy" />
              </div>
              <div>
                <h3 className="font-semibold text-navy">{previewDoc?.title}</h3>
                <p className="text-xs text-muted-foreground">{previewDoc?.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" className="bg-navy hover:bg-navy/90">
                <Download className="w-4 h-4 mr-1.5" />
                Télécharger
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPreviewDoc(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Document Preview */}
          <div className="flex-1 p-8 overflow-auto bg-secondary/30">
            <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-border p-8 min-h-full">
              {/* Mock Document Content */}
              <div className="space-y-6">
                <div className="text-center border-b border-border pb-6">
                  <h1 className="text-xl font-bold text-navy mb-2">{previewDoc?.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    Exercice Budgétaire 2025
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="font-semibold text-navy mb-2">1. Contexte et Justification</h2>
                    <div className="h-4 bg-secondary rounded w-full" />
                    <div className="h-4 bg-secondary rounded w-5/6 mt-2" />
                    <div className="h-4 bg-secondary rounded w-4/6 mt-2" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-navy mb-2">2. Objectifs Stratégiques</h2>
                    <div className="h-4 bg-secondary rounded w-full" />
                    <div className="h-4 bg-secondary rounded w-3/4 mt-2" />
                    <div className="h-4 bg-secondary rounded w-5/6 mt-2" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-navy mb-2">3. Allocation Budgétaire</h2>
                    <div className="grid grid-cols-3 gap-4 mt-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-24 bg-secondary rounded" />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-semibold text-navy mb-2">4. Plan d&apos;Action</h2>
                    <div className="h-32 bg-secondary rounded" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
