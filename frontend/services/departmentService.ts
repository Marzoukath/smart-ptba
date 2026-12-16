import { apiClient } from '@/lib/api'
import { Department, DepartmentCreate, DepartmentUpdate } from '@/types/department'

export const departmentService = {
  getAll: () => apiClient.get<Department[]>('/admin/departements'),
  getById: (id: string) => apiClient.get<Department>(`/admin/departements/${id}`),
  create: (data: DepartmentCreate) => apiClient.post<Department>('/admin/departements', data),
  update: (id: string, data: DepartmentUpdate) => apiClient.put<Department>(`/admin/departements/${id}`, data),
  delete: (id: string) => apiClient.delete<Department>(`/admin/departements/${id}`),
}
