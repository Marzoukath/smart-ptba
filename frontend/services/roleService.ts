import { apiClient } from '@/lib/api'
import { Role, RoleCreate, RoleUpdate } from '@/types/role'

export const roleService = {
  getAll: () => apiClient.get<Role[]>('/admin/roles'),
  create: (data: RoleCreate) => apiClient.post<Role>('/admin/roles', data),
  update: (id: string, data: RoleUpdate) => apiClient.put<Role>(`/admin/roles/${id}`, data),
  delete: (id: string) => apiClient.delete<Role>(`/admin/roles/${id}`),
}
