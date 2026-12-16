"use client"

import React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { departmentSchema, type DepartmentFormData } from "@/lib/validations"
import { Department } from "@/types/department"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface DepartmentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: DepartmentFormData) => Promise<void>
  department?: Department | null
  isLoading?: boolean
}

export function DepartmentForm({ open, onOpenChange, onSubmit, department, isLoading = false }: DepartmentFormProps) {
  const form = useForm<DepartmentFormData>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      code: department?.code || "",
      nom: department?.nom || "",
      plafond_alloue: department?.plafond_alloue || 0,
    },
  })

  React.useEffect(() => {
    if (department) {
      form.reset({ code: department.code, nom: department.nom, plafond_alloue: department.plafond_alloue })
    } else {
      form.reset({ code: "", nom: "", plafond_alloue: 0 })
    }
  }, [department, form])

  const handleSubmit = async (data: DepartmentFormData) => {
    await onSubmit(data)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-navy">{department ? "Modifier le département" : "Nouveau département"}</DialogTitle>
          <DialogDescription>{department ? "Modifiez les informations du département" : "Créez un nouveau département"}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField control={form.control} name="code" render={({ field }) => (
              <FormItem>
                <FormLabel>Code *</FormLabel>
                <FormControl><Input placeholder="Ex: DG, DT" {...field} className="uppercase" disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="nom" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom du département *</FormLabel>
                <FormControl><Input placeholder="Ex: Direction Générale" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="plafond_alloue" render={({ field }) => (
              <FormItem>
                <FormLabel>Plafond alloué (FCFA)</FormLabel>
                <FormControl><Input type="number" placeholder="0" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>Annuler</Button>
              <Button type="submit" className="bg-navy hover:bg-navy/90" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {department ? "Mettre à jour" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
