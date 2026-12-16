import { z } from "zod"

export const departmentSchema = z.object({
  code: z.string().min(2, "Le code doit contenir au moins 2 caractères").max(10, "Le code ne peut pas dépasser 10 caractères"),
  nom: z.string().min(3, "Le nom doit contenir au moins 3 caractères").max(100, "Le nom ne peut pas dépasser 100 caractères"),
  plafond_alloue: z.coerce.number().min(0, "Le plafond doit être positif").default(0),
})

export type DepartmentFormData = z.infer<typeof departmentSchema>

export const roleSchema = z.object({
  code: z.string().min(2, "Le code doit contenir au moins 2 caractères").max(20, "Le code ne peut pas dépasser 20 caractères"),
  libelle: z.string().min(3, "Le libellé doit contenir au moins 3 caractères").max(100, "Le libellé ne peut pas dépasser 100 caractères"),
  permission_ids: z.array(z.string()).optional(),
})

export type RoleFormData = z.infer<typeof roleSchema>

export const userCreateSchema = z.object({
  email: z.string().email("Email invalide").min(5, "L'email doit contenir au moins 5 caractères"),
  nom_complet: z.string().min(3, "Le nom complet doit contenir au moins 3 caractères").max(100, "Le nom complet ne peut pas dépasser 100 caractères"),
  mot_de_passe: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  role_id: z.string().min(1, "Veuillez sélectionner un rôle"),
  departement_id: z.string().optional().or(z.literal("none")),
})

export const userUpdateSchema = z.object({
  email: z.string().email("Email invalide").optional(),
  nom_complet: z.string().min(3, "Le nom complet doit contenir au moins 3 caractères").optional(),
  mot_de_passe: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères").optional().or(z.literal("")),
  role_id: z.string().optional(),
  departement_id: z.string().optional().or(z.literal("none")),
})

export type UserCreateFormData = z.infer<typeof userCreateSchema>
export type UserUpdateFormData = z.infer<typeof userUpdateSchema>
