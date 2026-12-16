"use client"

import React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { roleSchema, type RoleFormData } from "@/lib/validations"
import { Role } from "@/types/role"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface RoleFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: RoleFormData) => Promise<void>
  role?: Role | null
  isLoading?: boolean
}

export function RoleForm({ open, onOpenChange, onSubmit, role, isLoading = false }: RoleFormProps) {
  const form = useForm<RoleFormData>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      code: role?.code || "",
      libelle: role?.libelle || "",
      permission_ids: role?.permissions.map(p => p.id) || [],
    },
  })

  React.useEffect(() => {
    if (role) {
      form.reset({ code: role.code, libelle: role.libelle, permission_ids: role.permissions.map(p => p.id) })
    } else {
      form.reset({ code: "", libelle: "", permission_ids: [] })
    }
  }, [role, form])

  const handleSubmit = async (data: RoleFormData) => {
    await onSubmit(data)
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-navy">{role ? "Modifier le rôle" : "Nouveau rôle"}</DialogTitle>
          <DialogDescription>{role ? "Modifiez les informations du rôle" : "Créez un nouveau rôle"}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField control={form.control} name="code" render={({ field }) => (
              <FormItem>
                <FormLabel>Code *</FormLabel>
                <FormControl><Input placeholder="Ex: ADMIN, DG" {...field} className="uppercase" disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="libelle" render={({ field }) => (
              <FormItem>
                <FormLabel>Libellé *</FormLabel>
                <FormControl><Input placeholder="Ex: Administrateur" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>Annuler</Button>
              <Button type="submit" className="bg-navy hover:bg-navy/90" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {role ? "Mettre à jour" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
