export interface Permission {
  id: string
  code: string
  ressource: string
  description: string | null
}

export interface Role {
  id: string
  code: string
  libelle: string
  is_active: boolean
  created_at: string
  permissions: Permission[]
}

export interface RoleCreate {
  code: string
  libelle: string
  permission_ids?: string[]
}

export interface RoleUpdate {
  code?: string
  libelle?: string
  permission_ids?: string[]
}
