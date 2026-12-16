"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Upload,
  Cloud,
  Search,
  FileText,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"

interface RepertoirePrix {
  id: string
  code: string
  designation: string
  unite_mesure: string
  prix_bi: number
  prix_bs: number
  categorie: string | null
  date_mise_a_jour: string
  famille: string | null
  description: string | null
  specifications: string | null
}

const ITEMS_PER_PAGE = 10

function formatPrice(price: number): string {
  return price.toLocaleString("fr-FR") + " FCFA"
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString("fr-FR", { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
}

// Fonction pour tronquer le texte
function truncateText(text: string | null, maxWords: number = 5): string {
  if (!text) return "-"
  const words = text.split(' ')
  if (words.length <= maxWords) return text
  return words.slice(0, maxWords).join(' ') + '...'
}

// Composant pour afficher un texte tronqué avec tooltip
function TruncatedCell({ text, maxWords = 5 }: { text: string | null; maxWords?: number }) {
  if (!text) return <span className="text-muted-foreground text-sm">-</span>
  
  const words = text.split(' ')
  const isTruncated = words.length > maxWords
  const displayText = isTruncated ? words.slice(0, maxWords).join(' ') + '...' : text
  
  if (!isTruncated) {
    return <span className="text-sm">{text}</span>
  }
  
  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <span className="text-sm cursor-help">{displayText}</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-md p-3">
          <p className="text-sm whitespace-pre-wrap">{text}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default function RepertoirePrixPage() {
  const [articles, setArticles] = useState<RepertoirePrix[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [familles, setFamilles] = useState<string[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("Tous")
  const [familleFilter, setFamilleFilter] = useState("Tous")
  const [currentPage, setCurrentPage] = useState(1)
  
  // Modal pour voir les détails complets
  const [selectedArticle, setSelectedArticle] = useState<RepertoirePrix | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Charger les articles
  const loadArticles = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        skip: ((currentPage - 1) * ITEMS_PER_PAGE).toString(),
        limit: ITEMS_PER_PAGE.toString(),
      })
      
      if (searchQuery) {
        params.append('search', searchQuery)
      }
      
      if (categoryFilter && categoryFilter !== "Tous") {
        params.append('categorie', categoryFilter)
      }
      
      if (familleFilter && familleFilter !== "Tous") {
        params.append('famille', familleFilter)
      }
      
      const data = await apiClient.get<RepertoirePrix[]>(`/repertoire-prix?${params}`)
      setArticles(data)
      
      // Charger le compte total
      const countParams = new URLSearchParams()
      if (searchQuery) countParams.append('search', searchQuery)
      if (categoryFilter && categoryFilter !== "Tous") countParams.append('categorie', categoryFilter)
      if (familleFilter && familleFilter !== "Tous") countParams.append('famille', familleFilter)
      
      const countData = await apiClient.get<{ count: number }>(`/repertoire-prix/count?${countParams}`)
      setTotalCount(countData.count)
    } catch (error) {
      toast.error("Impossible de charger les articles", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setLoading(false)
    }
  }

  // Charger les catégories
  const loadCategories = async () => {
    try {
      const data = await apiClient.get<string[]>('/repertoire-prix/categories')
      setCategories(data)
    } catch (error) {
      console.error("Erreur lors du chargement des catégories:", error)
    }
  }

  // Charger les familles
  const loadFamilles = async () => {
    try {
      const data = await apiClient.get<string[]>('/repertoire-prix/familles')
      setFamilles(data)
    } catch (error) {
      console.error("Erreur lors du chargement des familles:", error)
    }
  }

  // Charger les données au montage et quand les filtres changent
  useEffect(() => {
    loadArticles()
  }, [currentPage, searchQuery, categoryFilter, familleFilter])

  useEffect(() => {
    loadCategories()
    loadFamilles()
  }, [])

  // Gestion du drag & drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      await handleFileUpload(files[0])
    }
  }

  // Gestion de l'upload de fichier
  const handleFileUpload = async (file: File) => {
    if (!file.name.endsWith('.pdf')) {
      toast.error("Format de fichier invalide", {
        description: "Veuillez sélectionner un fichier PDF",
      })
      return
    }

    try {
      setUploading(true)
      
      const formData = new FormData()
      formData.append('file', file)
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/repertoire-prix/upload`, {
        method: 'POST',
        body: formData,
      })
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Erreur lors du téléversement' }))
        throw new Error(error.detail || 'Erreur lors du téléversement')
      }
      
      const result = await response.json()
      
      toast.success("PDF traité avec succès", {
        description: `${result.articles_count} articles ont été importés/mis à jour`,
      })
      
      // Recharger les données
      await loadArticles()
      await loadCategories()
      await loadFamilles()
      setCurrentPage(1)
    } catch (error) {
      toast.error("Erreur lors du traitement du PDF", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setUploading(false)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleBrowseClick = () => {
    fileInputRef.current?.click()
  }

  const handleViewDetails = (article: RepertoirePrix) => {
    setSelectedArticle(article)
    setDetailsOpen(true)
  }

  // Pagination
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Répertoire des Prix</h1>
        <p className="text-muted-foreground mt-1">
          Gérez la Mercuriale et consultez les prix de référence
        </p>
      </div>

      {/* Upload Zone */}
      <Card className="border border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-navy">
            Téléverser une nouvelle Mercuriale
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200
              ${isDragging 
                ? "border-gold bg-gold/5" 
                : "border-border hover:border-gold/50 hover:bg-secondary/50"
              }
              ${uploading ? "opacity-50 pointer-events-none" : ""}
            `}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center">
                {uploading ? (
                  <Loader2 className="w-8 h-8 text-gold animate-spin" />
                ) : (
                  <Cloud className="w-8 h-8 text-gold" />
                )}
              </div>
              <div>
                <p className="text-lg font-medium text-navy">
                  {uploading ? "Traitement en cours..." : "Téléverser la nouvelle Mercuriale (PDF)"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {uploading 
                    ? "Extraction et importation des articles..." 
                    : "Glissez-déposez votre fichier ici ou cliquez pour parcourir"
                  }
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <Button 
                variant="outline" 
                className="mt-2"
                onClick={handleBrowseClick}
                disabled={uploading}
              >
                <Upload className="w-4 h-4 mr-2" />
                Parcourir les fichiers
              </Button>
            </div>
          </div>

          {/* Info sur les articles */}
          {totalCount > 0 && (
            <div className="mt-6 flex items-center gap-4 p-4 bg-secondary rounded-lg">
              <div className="w-10 h-10 bg-card rounded-lg flex items-center justify-center shadow-sm">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-navy">Répertoire des Prix</p>
                <p className="text-sm text-muted-foreground">
                  {totalCount} article{totalCount > 1 ? "s" : ""} disponible{totalCount > 1 ? "s" : ""}
                </p>
              </div>
              <Badge className="bg-green-100 text-green-800">
                Actif
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Table */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-lg font-semibold text-navy">
            Articles du Répertoire
          </CardTitle>
          <div className="flex items-center gap-3 flex-wrap">
            <Select 
              value={familleFilter} 
              onValueChange={(value) => {
                setFamilleFilter(value)
                setCurrentPage(1)
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Famille" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Tous">Toutes les familles</SelectItem>
                {familles.map((fam) => (
                  <SelectItem key={fam} value={fam}>
                    {truncateText(fam, 4)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select 
              value={categoryFilter} 
              onValueChange={(value) => {
                setCategoryFilter(value)
                setCurrentPage(1)
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Tous">Toutes</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un article..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="w-32">Code</TableHead>
                  <TableHead className="min-w-[200px]">Désignation</TableHead>
                  <TableHead className="min-w-[150px]">Famille</TableHead>
                  <TableHead className="min-w-[150px]">Spécifications</TableHead>
                  <TableHead className="w-24">Unité</TableHead>
                  <TableHead className="text-right w-32">Prix BI</TableHead>
                  <TableHead className="text-right w-32">Prix BS</TableHead>
                  <TableHead className="w-32">Catégorie</TableHead>
                  <TableHead className="w-32 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-gold" />
                      <p className="text-sm text-muted-foreground mt-2">Chargement...</p>
                    </TableCell>
                  </TableRow>
                ) : articles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      Aucun article trouvé
                    </TableCell>
                  </TableRow>
                ) : (
                  articles.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs">{item.code}</TableCell>
                      <TableCell className="font-medium text-navy">
                        <TruncatedCell text={item.designation} maxWords={8} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        <TruncatedCell text={item.famille} maxWords={5} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        <TruncatedCell text={item.specifications} maxWords={5} />
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{item.unite_mesure || "-"}</TableCell>
                      <TableCell className="text-right font-medium text-navy text-sm">
                        {formatPrice(item.prix_bi)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-navy text-sm">
                        {formatPrice(item.prix_bs)}
                      </TableCell>
                      <TableCell>
                        {item.categorie ? (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs">
                            {item.categorie}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleViewDetails(item)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {totalCount} article{totalCount > 1 ? "s" : ""} trouvé{totalCount > 1 ? "s" : ""} - Page {currentPage} sur {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let page: number
                  if (totalPages <= 5) {
                    page = i + 1
                  } else if (currentPage <= 3) {
                    page = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i
                  } else {
                    page = currentPage - 2 + i
                  }
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      className={currentPage === page ? "bg-navy hover:bg-navy/90" : ""}
                    >
                      {page}
                    </Button>
                  )
                })}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de détails */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-navy">Détails de l'article</DialogTitle>
            <DialogDescription>
              Informations complètes sur l'article sélectionné
            </DialogDescription>
          </DialogHeader>
          {selectedArticle && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Code</label>
                  <p className="font-mono text-sm mt-1">{selectedArticle.code}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Unité de mesure</label>
                  <p className="text-sm mt-1">{selectedArticle.unite_mesure || "-"}</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Désignation</label>
                <p className="text-sm mt-1 whitespace-pre-wrap">{selectedArticle.designation}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Famille</label>
                <p className="text-sm mt-1 whitespace-pre-wrap">{selectedArticle.famille || "-"}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Spécifications</label>
                <p className="text-sm mt-1 whitespace-pre-wrap">{selectedArticle.specifications || "-"}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Prix Budget Initial</label>
                  <p className="text-lg font-semibold text-navy mt-1">{formatPrice(selectedArticle.prix_bi)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Prix Budget Supplémentaire</label>
                  <p className="text-lg font-semibold text-navy mt-1">{formatPrice(selectedArticle.prix_bs)}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Catégorie</label>
                  <p className="text-sm mt-1">{selectedArticle.categorie || "-"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Date de mise à jour</label>
                  <p className="text-sm mt-1">{formatDate(selectedArticle.date_mise_a_jour)}</p>
                </div>
              </div>
              
              {selectedArticle.description && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Description</label>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{selectedArticle.description}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
