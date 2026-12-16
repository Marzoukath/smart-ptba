"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Upload,
  Sparkles,
  FileText,
  Send,
  Calendar as CalendarIcon,
  Target,
  Wallet,
  Loader2,
  CheckCircle2,
} from "lucide-react"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { cn } from "@/lib/utils"

interface NoteCadrageFormData {
  exercice: string
  enveloppe_estimative: string
  date_limite: Date | undefined
  orientations: string
  objectif_global: string
  pdf_officiel_url: string
}

interface NoteCadrage {
  id: string
  exercice: number
  enveloppe_estimative: number
  date_limite: string
  orientations: string | null
  objectif_global: string
  pdf_officiel_url: string | null
  statut: string
  created_at: string
}

export default function NoteCadragePage() {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previousNotes, setPreviousNotes] = useState<NoteCadrage[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [formData, setFormData] = useState<NoteCadrageFormData>({
    exercice: new Date().getFullYear().toString(),
    enveloppe_estimative: "",
    date_limite: undefined,
    orientations: "",
    objectif_global: "",
    pdf_officiel_url: "",
  })

  const [extractedData, setExtractedData] = useState<{
    enveloppe: string
    objectif: string
  } | null>(null)

  // Charger les notes de cadrage précédentes
  const loadPreviousNotes = async () => {
    try {
      setLoading(true)
      const notes = await apiClient.get<NoteCadrage[]>('/notes-cadrage?limit=5')
      setPreviousNotes(notes)
    } catch (error) {
      console.error("Erreur lors du chargement des notes:", error)
      toast.error("Impossible de charger les notes précédentes")
    } finally {
      setLoading(false)
    }
  }

  // Charger les notes au montage
  useEffect(() => {
    loadPreviousNotes()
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
      await handleFileSelection(files[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelection(files[0])
    }
  }

  const handleFileSelection = async (file: File) => {
    if (!file.name.endsWith('.pdf')) {
      toast.error("Format de fichier invalide", {
        description: "Veuillez sélectionner un fichier PDF",
      })
      return
    }

    setSelectedFile(file)
    toast.success("Fichier sélectionné", {
      description: `${file.name} sera téléversé lors de la publication`,
    })

    // Simulation d'extraction IA (à remplacer par une vraie extraction plus tard)
    setUploading(true)
    setTimeout(() => {
      setExtractedData({
        enveloppe: "2450000000",
        objectif: "Améliorer l'efficacité opérationnelle et renforcer les capacités institutionnelles pour une meilleure prestation des services publics.",
      })
      setUploading(false)
      toast.info("Extraction simulée", {
        description: "Les données ont été extraites du PDF (simulation)",
      })
    }, 1500)
  }

  const handleBrowseClick = () => {
    fileInputRef.current?.click()
  }

  const applyExtractedData = () => {
    if (extractedData) {
      setFormData({
        ...formData,
        enveloppe_estimative: extractedData.enveloppe,
        objectif_global: extractedData.objectif,
      })
      setExtractedData(null)
      toast.success("Données appliquées", {
        description: "Les données extraites ont été appliquées au formulaire",
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.exercice) {
      toast.error("Exercice requis", {
        description: "Veuillez saisir l'exercice budgétaire",
      })
      return
    }

    if (!formData.enveloppe_estimative) {
      toast.error("Enveloppe requise", {
        description: "Veuillez saisir l'enveloppe budgétaire",
      })
      return
    }

    if (!formData.date_limite) {
      toast.error("Date limite requise", {
        description: "Veuillez sélectionner une date limite de soumission",
      })
      return
    }

    if (!formData.objectif_global) {
      toast.error("Objectif requis", {
        description: "Veuillez saisir l'objectif global",
      })
      return
    }

    try {
      setSubmitting(true)

      // Upload du fichier PDF si sélectionné
      let pdfUrl = formData.pdf_officiel_url
      if (selectedFile) {
        // TODO: Implémenter l'upload du fichier vers un serveur de stockage
        // Pour l'instant, on simule avec le nom du fichier
        pdfUrl = `/uploads/notes-cadrage/${selectedFile.name}`
        toast.info("Upload du fichier...", {
          description: "Le fichier sera uploadé (fonctionnalité à implémenter)",
        })
      }

      // Préparer les données pour l'API
      const payload = {
        exercice: parseInt(formData.exercice),
        enveloppe_estimative: parseFloat(formData.enveloppe_estimative.replace(/[^\d.]/g, '')),
        date_limite: format(formData.date_limite, 'yyyy-MM-dd'),
        orientations: formData.orientations || null,
        objectif_global: formData.objectif_global,
        pdf_officiel_url: pdfUrl || null,
      }

      // Appel API
      await apiClient.post('/notes-cadrage', payload)

      toast.success("Note de cadrage publiée", {
        description: `La note de cadrage pour l'exercice ${formData.exercice} a été publiée avec succès`,
      })

      // Réinitialiser le formulaire
      setFormData({
        exercice: (new Date().getFullYear() + 1).toString(),
        enveloppe_estimative: "",
        date_limite: undefined,
        orientations: "",
        objectif_global: "",
        pdf_officiel_url: "",
      })
      setSelectedFile(null)
      setExtractedData(null)

      // Recharger les notes précédentes
      await loadPreviousNotes()

    } catch (error) {
      toast.error("Erreur lors de la publication", {
        description: error instanceof Error ? error.message : "Une erreur est survenue",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return format(date, "dd MMM yyyy", { locale: fr })
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Publication de la Note de Cadrage</h1>
        <p className="text-muted-foreground mt-1">
          Définissez l&apos;enveloppe budgétaire et les objectifs pour l&apos;exercice
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Form */}
          <Card className="border border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-navy flex items-center gap-2">
                <Target className="w-5 h-5 text-gold" />
                Informations de Cadrage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Exercice */}
              <div className="space-y-2">
                <Label htmlFor="exercice" className="text-sm font-medium text-navy">
                  Exercice Budgétaire <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="exercice"
                    type="number"
                    value={formData.exercice}
                    onChange={(e) => setFormData({ ...formData, exercice: e.target.value })}
                    className="pl-10"
                    placeholder="2025"
                    required
                    min={new Date().getFullYear()}
                  />
                </div>
              </div>

              {/* Enveloppe Budgétaire */}
              <div className="space-y-2">
                <Label htmlFor="enveloppe" className="text-sm font-medium text-navy">
                  Enveloppe Budgétaire (FCFA) <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="enveloppe"
                    type="number"
                    value={formData.enveloppe_estimative}
                    onChange={(e) => setFormData({ ...formData, enveloppe_estimative: e.target.value })}
                    className="pl-10"
                    placeholder="2500000000"
                    required
                    min={0}
                  />
                </div>
                {formData.enveloppe_estimative && (
                  <p className="text-xs text-muted-foreground">
                    {parseFloat(formData.enveloppe_estimative).toLocaleString('fr-FR')} FCFA
                  </p>
                )}
              </div>

              {/* Date Limite */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-navy">
                  Date Limite de Soumission <span className="text-red-500">*</span>
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !formData.date_limite && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.date_limite ? (
                        format(formData.date_limite, "PPP", { locale: fr })
                      ) : (
                        <span>Sélectionner une date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.date_limite}
                      onSelect={(date) => setFormData({ ...formData, date_limite: date })}
                      disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Objectif Global */}
              <div className="space-y-2">
                <Label htmlFor="objectif" className="text-sm font-medium text-navy">
                  Objectif Global <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="objectif"
                  value={formData.objectif_global}
                  onChange={(e) => setFormData({ ...formData, objectif_global: e.target.value })}
                  placeholder="Décrivez l'objectif principal de l'exercice budgétaire..."
                  className="min-h-32 resize-none"
                  required
                />
              </div>

              {/* Orientations (optionnel) */}
              <div className="space-y-2">
                <Label htmlFor="orientations" className="text-sm font-medium text-navy">
                  Orientations Stratégiques (optionnel)
                </Label>
                <Textarea
                  id="orientations"
                  value={formData.orientations}
                  onChange={(e) => setFormData({ ...formData, orientations: e.target.value })}
                  placeholder="Décrivez les orientations stratégiques..."
                  className="min-h-24 resize-none"
                />
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full bg-navy hover:bg-navy/90"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Publication en cours...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Publier la Note de Cadrage
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Right: File Upload */}
          <Card className="border border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-navy flex items-center gap-2">
                <FileText className="w-5 h-5 text-gold" />
                Document Officiel
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Upload Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                  relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200
                  ${isDragging 
                    ? "border-gold bg-gold/5" 
                    : "border-border hover:border-gold/50 hover:bg-secondary/50"
                  }
                  ${uploading ? "opacity-50 pointer-events-none" : ""}
                `}
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-gold/20 to-gold/5 rounded-full flex items-center justify-center relative">
                    {uploading ? (
                      <Loader2 className="w-7 h-7 text-gold animate-spin" />
                    ) : selectedFile ? (
                      <CheckCircle2 className="w-7 h-7 text-green-600" />
                    ) : (
                      <>
                        <FileText className="w-7 h-7 text-gold" />
                        <div className="absolute -top-1 -right-1 w-6 h-6 bg-navy rounded-full flex items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 text-gold" />
                        </div>
                      </>
                    )}
                  </div>
                  <div>
                    <p className="text-base font-medium text-navy">
                      {selectedFile ? selectedFile.name : "Téléverser le document PDF"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {uploading 
                        ? "Extraction des données en cours..." 
                        : selectedFile
                        ? "Fichier prêt à être publié"
                        : "Glissez-déposez ou cliquez pour sélectionner"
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
                    type="button"
                    variant="outline" 
                    className="mt-2"
                    onClick={handleBrowseClick}
                    disabled={uploading}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {selectedFile ? "Changer de fichier" : "Sélectionner un fichier"}
                  </Button>
                </div>
              </div>

              {/* Extracted Data Preview */}
              {extractedData && (
                <div className="p-4 bg-gold/5 border border-gold/20 rounded-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gold" />
                    <span className="text-sm font-medium text-navy">Données extraites (simulation)</span>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3 bg-white rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Enveloppe Budgétaire</p>
                      <p className="text-sm font-medium text-navy">
                        {parseFloat(extractedData.enveloppe).toLocaleString('fr-FR')} FCFA
                      </p>
                    </div>
                    <div className="p-3 bg-white rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Objectif Global</p>
                      <p className="text-sm text-navy">{extractedData.objectif}</p>
                    </div>
                  </div>
                  <Button 
                    type="button"
                    onClick={applyExtractedData}
                    className="w-full bg-gold hover:bg-gold/90 text-navy"
                  >
                    Appliquer ces données
                  </Button>
                </div>
              )}

              {/* Info Box */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-900">
                  <strong>Note:</strong> Le document PDF sera stocké et accessible aux utilisateurs. 
                  L&apos;extraction automatique des données est une fonctionnalité en développement.
                </p>
              </div>

              {/* Previous Notes */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-navy">Notes précédentes</p>
                {loading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="w-5 h-5 animate-spin text-gold" />
                  </div>
                ) : previousNotes.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    Aucune note de cadrage publiée
                  </div>
                ) : (
                  previousNotes.map((note) => (
                    <div
                      key={note.id}
                      className="flex items-center justify-between p-3 bg-secondary rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-navy">Note de Cadrage {note.exercice}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(note.created_at)}</p>
                        </div>
                      </div>
                      <Badge 
                        variant="default"
                        className="bg-green-100 text-green-800"
                      >
                        Publié
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
