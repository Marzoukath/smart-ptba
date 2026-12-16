const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'

export const apiClient = {
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Erreur réseau' }))
      throw new Error(error.detail || error.message || 'Erreur lors de la requête')
    }
    return response.json()
  },

  async post<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Erreur réseau' }))
      throw new Error(error.detail || error.message || 'Erreur lors de la création')
    }
    return response.json()
  },

  async put<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      let errorMessage = 'Erreur lors de la mise à jour'
      
      try {
        const error = await response.json()
        // Extraire le message d'erreur du backend
        errorMessage = error.detail || error.message || errorMessage
      } catch {
        // Si on ne peut pas parser l'erreur, utiliser le message par défaut
        errorMessage = 'Erreur lors de la mise à jour'
      }
      
      throw new Error(errorMessage)
    }
    return response.json()
  },

  async delete<T>(endpoint: string): Promise<T | null> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!response.ok) {
      let errorMessage = 'Erreur lors de la suppression'
      
      try {
        const error = await response.json()
        // Extraire le message d'erreur du backend
        errorMessage = error.detail || error.message || errorMessage
      } catch {
        // Si on ne peut pas parser l'erreur, utiliser un message par défaut
        if (response.status === 409) {
          errorMessage = 'Impossible de supprimer : cet élément est utilisé par d\'autres données'
        }
      }
      
      throw new Error(errorMessage)
    }
    
    // Si la réponse est vide (204 No Content) ou n'a pas de body, retourner null
    const text = await response.text()
    if (!text || text.trim() === '') {
      return null as T | null
    }
    
    try {
      return JSON.parse(text)
    } catch {
      return null as T | null
    }
  },
}
