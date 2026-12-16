import { Role } from './role'
import { Department } from './department'

export interface User {
  id: string
  email: string
  nom_complet: string
  role_id: string
  departement_id: string | null
  is_active: boolean
  created_at: string
  role: Role
  departement: Department | null
}

export interface UserCreate {
  email: string
  nom_complet: string
  mot_de_passe: string
  role_id: string
  departement_id?: string
}

export interface UserUpdate {
  email?: string
  nom_complet?: string
  mot_de_passe?: string
  role_id?: string
  departement_id?: string
  is_active?: boolean
}
