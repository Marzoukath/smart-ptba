"use client"

import React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { userCreateSchema, userUpdateSchema, type UserCreateFormData, type UserUpdateFormData } from "@/lib/validations"
import { User } from "@/types/user"
import { Role } from "@/types/role"
import { Department } from "@/types/department"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface UserFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: UserCreateFormData | UserUpdateFormData) => Promise<void>
  user?: User | null
  roles: Role[]
  departments: Department[]
  isLoading?: boolean
}

export function UserForm({ open, onOpenChange, onSubmit, user, roles, departments, isLoading = false }: UserFormProps) {
  const isEditing = !!user
  const form = useForm<UserCreateFormData | UserUpdateFormData>({
    resolver: zodResolver(isEditing ? userUpdateSchema : userCreateSchema),
    defaultValues: {
      email: user?.email || "",
      nom_complet: user?.nom_complet || "",
      mot_de_passe: "",
      role_id: user?.role_id || "",
      departement_id: user?.departement_id || "",
    },
  })

  React.useEffect(() => {
    if (user) {
      form.reset({ email: user.email, nom_complet: user.nom_complet, mot_de_passe: "", role_id: user.role_id, departement_id: user.departement_id || "" })
    } else {
      form.reset({ email: "", nom_complet: "", mot_de_passe: "", role_id: "", departement_id: "" })
    }
  }, [user, form])

  const handleSubmit = async (data: UserCreateFormData | UserUpdateFormData) => {
    // Nettoyer les données avant envoi
    const cleanedData = { ...data }
    
    // Si "none" est sélectionné, on envoie undefined pour departement_id
    if (cleanedData.departement_id === "none") {
      cleanedData.departement_id = undefined
    }
    
    if (isEditing && !data.mot_de_passe) {
      const { mot_de_passe, ...dataWithoutPassword } = cleanedData as UserUpdateFormData
      await onSubmit(dataWithoutPassword)
    } else {
      await onSubmit(cleanedData)
    }
    form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="text-navy">{user ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</DialogTitle>
          <DialogDescription>{user ? "Modifiez les informations de l'utilisateur" : "Créez un nouvel utilisateur"}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField control={form.control} name="nom_complet" render={({ field }) => (
              <FormItem>
                <FormLabel>Nom complet *</FormLabel>
                <FormControl><Input placeholder="Ex: Jean Dupont" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email *</FormLabel>
                <FormControl><Input type="email" placeholder="jean.dupont@example.com" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="mot_de_passe" render={({ field }) => (
              <FormItem>
                <FormLabel>Mot de passe {isEditing ? "(laisser vide pour ne pas modifier)" : "*"}</FormLabel>
                <FormControl><Input type="password" placeholder="••••••••" {...field} disabled={isLoading} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="role_id" render={({ field }) => (
              <FormItem>
                <FormLabel>Rôle *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                  <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner un rôle" /></SelectTrigger></FormControl>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>{role.libelle} ({role.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="departement_id" render={({ field }) => (
              <FormItem>
                <FormLabel>Département</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || undefined} disabled={isLoading}>
                  <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner un département (optionnel)" /></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="none">Aucun département</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>{dept.nom} ({dept.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>Annuler</Button>
              <Button type="submit" className="bg-navy hover:bg-navy/90" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {user ? "Mettre à jour" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
