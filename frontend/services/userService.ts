import { apiClient } from '@/lib/api'
import { User, UserCreate, UserUpdate } from '@/types/user'

export const userService = {
  getAll: () => apiClient.get<User[]>('/admin/utilisateurs'),
  create: (data: UserCreate) => apiClient.post<User>('/admin/utilisateurs', data),
  update: (id: string, data: UserUpdate) => apiClient.put<User>(`/admin/utilisateurs/${id}`, data),
  delete: (id: string) => apiClient.delete<User>(`/admin/utilisateurs/${id}`),
}
