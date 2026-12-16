export interface Department {
  id: string
  code: string
  nom: string
  plafond_alloue: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DepartmentCreate {
  code: string
  nom: string
  plafond_alloue: number
}

export interface DepartmentUpdate {
  code?: string
  nom?: string
  plafond_alloue?: number
  is_active?: boolean
}
