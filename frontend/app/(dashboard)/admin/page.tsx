"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Ban,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { departmentService } from "@/services/departmentService"
import { roleService } from "@/services/roleService"
import { userService } from "@/services/userService"
import type { Department } from "@/types/department"
import type { Role } from "@/types/role"
import type { User } from "@/types/user"
import type { DepartmentFormData, RoleFormData, UserCreateFormData, UserUpdateFormData } from "@/lib/validations"
import { DepartmentForm } from "./components/DepartmentForm"
import { RoleForm } from "./components/RoleForm"
import { UserForm } from "./components/UserForm"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const ITEMS_PER_PAGE = 5

function Pagination({ 
  currentPage, 
  totalPages, 
  onPageChange 
}: { 
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void 
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border">
      <p className="text-sm text-muted-foreground">
        Page {currentPage} sur {totalPages}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <Button
            key={page}
            variant={currentPage === page ? "default" : "outline"}
            size="sm"
            onClick={() => onPageChange(page)}
            className={currentPage === page ? "bg-navy hover:bg-navy/90" : ""}
          >
            {page}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

function ActionButtons({ onEdit, onDisable, onDelete }: { onEdit: () => void; onDisable: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-navy hover:bg-secondary"
        onClick={onEdit}
      >
        <Pencil className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-orange-600 hover:bg-orange-50"
        onClick={onDisable}
      >
        <Ban className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
        onClick={onDelete}
      >
        <Trash2 className="w-4 h-4" />
      </Button>
    </div>
  )
}

export default function AdminPage() {
  // États pour les données
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  
  // États de chargement
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingRoles, setLoadingRoles] = useState(true)
  const [loadingDepartments, setLoadingDepartments] = useState(true)
  const [formLoading, setFormLoading] = useState(false)

  // États de recherche et pagination
  const [usersSearch, setUsersSearch] = useState("")
  const [usersPage, setUsersPage] = useState(1)
  const [rolesSearch, setRolesSearch] = useState("")
  const [rolesPage, setRolesPage] = useState(1)
  const [departmentsSearch, setDepartmentsSearch] = useState("")
  const [departmentsPage, setDepartmentsPage] = useState(1)

  // États pour les modales
  const [departmentFormOpen, setDepartmentFormOpen] = useState(false)
  const [roleFormOpen, setRoleFormOpen] = useState(false)
  const [userFormOpen, setUserFormOpen] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  
  // État pour la boîte de dialogue de confirmation
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean
    title: string
    description: string
    onConfirm: () => void
  }>({ open: false, title: "", description: "", onConfirm: () => {} })

  // Charger les utilisateurs
  const loadUsers = async () => {
    try {
      setLoadingUsers(true)
      const data = await userService.getAll()
      setUsers(data)
    } catch (error) {
      toast.error("Impossible de charger les utilisateurs", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setLoadingUsers(false)
    }
  }

  // Charger les rôles
  const loadRoles = async () => {
    try {
      setLoadingRoles(true)
      const data = await roleService.getAll()
      setRoles(data)
    } catch (error) {
      toast.error("Impossible de charger les rôles", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setLoadingRoles(false)
    }
  }

  // Charger les départements
  const loadDepartments = async () => {
    try {
      setLoadingDepartments(true)
      const data = await departmentService.getAll()
      setDepartments(data)
    } catch (error) {
      toast.error("Impossible de charger les départements", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setLoadingDepartments(false)
    }
  }

  // Charger toutes les données au montage
  useEffect(() => {
    loadUsers()
    loadRoles()
    loadDepartments()
  }, [])

  // === DÉPARTEMENTS ===
  const handleCreateDepartment = () => {
    setEditingDepartment(null)
    setDepartmentFormOpen(true)
  }

  const handleEditDepartment = (department: Department) => {
    setEditingDepartment(department)
    setDepartmentFormOpen(true)
  }

  const handleSubmitDepartment = async (data: DepartmentFormData) => {
    try {
      setFormLoading(true)
      if (editingDepartment) {
        await departmentService.update(editingDepartment.id, data)
        toast.success("Département modifié avec succès", {
          description: `Le département ${data.nom} a été mis à jour.`,
        })
      } else {
        await departmentService.create(data)
        toast.success("Département créé avec succès", {
          description: `Le département ${data.nom} a été ajouté.`,
        })
      }
      setDepartmentFormOpen(false)
      setEditingDepartment(null)
      loadDepartments()
    } catch (error) {
      toast.error("Erreur lors de l'opération", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setFormLoading(false)
    }
  }

  const handleDeleteDepartment = (department: Department) => {
    setDeleteDialog({
      open: true,
      title: "Supprimer le département",
      description: `Êtes-vous sûr de vouloir supprimer le département "${department.nom}" ? Cette action est irréversible.`,
      onConfirm: async () => {
        // Fermer le dialogue immédiatement
        setDeleteDialog({ open: false, title: "", description: "", onConfirm: () => {} })
        
        try {
          await departmentService.delete(department.id)
          toast.success("Département supprimé", {
            description: `Le département ${department.nom} a été supprimé.`,
          })
          // Recharger après suppression réussie
          await loadDepartments()
        } catch (error) {
          toast.error("Erreur lors de la suppression", {
            description: error instanceof Error ? error.message : "Une erreur est survenue",
          })
        }
      },
    })
  }

  const handleToggleDepartmentStatus = async (id: string, currentStatus: boolean) => {
    try {
      await departmentService.update(id, { is_active: !currentStatus })
      toast.success("Statut modifié", {
        description: `Le département est maintenant ${!currentStatus ? "actif" : "inactif"}.`,
      })
      loadDepartments()
    } catch (error) {
      toast.error("Erreur lors de la modification", {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }

  // === RÔLES ===
  const handleCreateRole = () => {
    setEditingRole(null)
    setRoleFormOpen(true)
  }

  const handleEditRole = (role: Role) => {
    setEditingRole(role)
    setRoleFormOpen(true)
  }

  const handleSubmitRole = async (data: RoleFormData) => {
    try {
      setFormLoading(true)
      if (editingRole) {
        await roleService.update(editingRole.id, data)
        toast.success("Rôle modifié avec succès", {
          description: `Le rôle ${data.libelle} a été mis à jour.`,
        })
      } else {
        await roleService.create(data)
        toast.success("Rôle créé avec succès", {
          description: `Le rôle ${data.libelle} a été ajouté.`,
        })
      }
      setRoleFormOpen(false)
      setEditingRole(null)
      loadRoles()
    } catch (error) {
      toast.error("Erreur lors de l'opération", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setFormLoading(false)
    }
  }

  const handleDeleteRole = (role: Role) => {
    setDeleteDialog({
      open: true,
      title: "Supprimer le rôle",
      description: `Êtes-vous sûr de vouloir supprimer le rôle "${role.libelle}" ? Cette action est irréversible.`,
      onConfirm: async () => {
        // Fermer le dialogue immédiatement
        setDeleteDialog({ open: false, title: "", description: "", onConfirm: () => {} })
        
        try {
          await roleService.delete(role.id)
          toast.success("Rôle supprimé", {
            description: `Le rôle ${role.libelle} a été supprimé.`,
          })
          // Recharger après suppression réussie
          await loadRoles()
        } catch (error) {
          toast.error("Erreur lors de la suppression", {
            description: error instanceof Error ? error.message : "Une erreur est survenue",
          })
        }
      },
    })
  }

  const handleToggleRoleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await roleService.update(id, { is_active: !currentStatus })
      toast.success("Statut modifié", {
        description: `Le rôle est maintenant ${!currentStatus ? "actif" : "inactif"}.`,
      })
      loadRoles()
    } catch (error) {
      toast.error("Erreur lors de la modification", {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }

  // === UTILISATEURS ===
  const handleCreateUser = () => {
    setEditingUser(null)
    setUserFormOpen(true)
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setUserFormOpen(true)
  }

  const handleSubmitUser = async (data: UserCreateFormData | UserUpdateFormData) => {
    try {
      setFormLoading(true)
      if (editingUser) {
        await userService.update(editingUser.id, data)
        toast.success("Utilisateur modifié avec succès", {
          description: `L'utilisateur ${data.nom_complet} a été mis à jour.`,
        })
      } else {
        await userService.create(data as UserCreateFormData)
        toast.success("Utilisateur créé avec succès", {
          description: `L'utilisateur ${data.nom_complet} a été ajouté.`,
        })
      }
      setUserFormOpen(false)
      setEditingUser(null)
      loadUsers()
    } catch (error) {
      toast.error("Erreur lors de l'opération", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setFormLoading(false)
    }
  }

  const handleDeleteUser = (user: User) => {
    setDeleteDialog({
      open: true,
      title: "Supprimer l'utilisateur",
      description: `Êtes-vous sûr de vouloir supprimer l'utilisateur "${user.nom_complet}" ? Cette action est irréversible.`,
      onConfirm: async () => {
        // Fermer le dialogue immédiatement
        setDeleteDialog({ open: false, title: "", description: "", onConfirm: () => {} })
        
        try {
          await userService.delete(user.id)
          toast.success("Utilisateur supprimé", {
            description: `L'utilisateur ${user.nom_complet} a été supprimé.`,
          })
          // Recharger après suppression réussie
          await loadUsers()
        } catch (error) {
          toast.error("Erreur lors de la suppression", {
            description: error instanceof Error ? error.message : "Une erreur est survenue",
          })
        }
      },
    })
  }

  const handleToggleUserStatus = async (id: string, currentStatus: boolean) => {
    try {
      await userService.update(id, { is_active: !currentStatus })
      toast.success("Statut modifié", {
        description: `L'utilisateur est maintenant ${!currentStatus ? "actif" : "inactif"}.`,
      })
      loadUsers()
    } catch (error) {
      toast.error("Erreur lors de la modification", {
        description: error instanceof Error ? error.message : undefined,
      })
    }
  }



  // Filter and paginate users
  const filteredUsers = users.filter(
    (user) =>
      user.nom_complet.toLowerCase().includes(usersSearch.toLowerCase()) ||
      user.email.toLowerCase().includes(usersSearch.toLowerCase()) ||
      user.role.libelle.toLowerCase().includes(usersSearch.toLowerCase())
  )

  const usersTotalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE)
  const paginatedUsers = filteredUsers.slice(
    (usersPage - 1) * ITEMS_PER_PAGE,
    usersPage * ITEMS_PER_PAGE
  )



  // Filter and paginate roles
  const filteredRoles = roles.filter(
    (role) =>
      role.libelle.toLowerCase().includes(rolesSearch.toLowerCase()) ||
      role.code.toLowerCase().includes(rolesSearch.toLowerCase())
  )
  const rolesTotalPages = Math.ceil(filteredRoles.length / ITEMS_PER_PAGE)
  const paginatedRoles = filteredRoles.slice(
    (rolesPage - 1) * ITEMS_PER_PAGE,
    rolesPage * ITEMS_PER_PAGE
  )

  // Filter and paginate departments
  const filteredDepartments = departments.filter(
    (dept) =>
      dept.nom.toLowerCase().includes(departmentsSearch.toLowerCase()) ||
      dept.code.toLowerCase().includes(departmentsSearch.toLowerCase())
  )

  const departmentsTotalPages = Math.ceil(filteredDepartments.length / ITEMS_PER_PAGE)
  const paginatedDepartments = filteredDepartments.slice(
    (departmentsPage - 1) * ITEMS_PER_PAGE,
    departmentsPage * ITEMS_PER_PAGE
  )

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Administration</h1>
        <p className="text-muted-foreground mt-1">
          Gérez les utilisateurs, rôles et départements
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="utilisateurs" className="space-y-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="utilisateurs">Utilisateurs</TabsTrigger>
          <TabsTrigger value="roles">Rôles & Permissions</TabsTrigger>
          <TabsTrigger value="departements">Départements</TabsTrigger>
        </TabsList>

        {/* Utilisateurs Tab */}
        <TabsContent value="utilisateurs" className="space-y-4">
          <Card className="border border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg font-semibold text-navy">
                Liste des Utilisateurs
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher..."
                    value={usersSearch}
                    onChange={(e) => {
                      setUsersSearch(e.target.value)
                      setUsersPage(1)
                    }}
                    className="pl-10"
                  />
                </div>
                <Button className="bg-navy hover:bg-navy/90" onClick={handleCreateUser}>
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50">
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Département</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-center w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsers ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        Chargement...
                      </TableCell>
                    </TableRow>
                  ) : paginatedUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Aucun utilisateur trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium text-navy">{user.nom_complet}</TableCell>
                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-gold/10 text-gold">
                            {user.role.libelle}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.departement?.nom || "N/A"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={user.is_active ? "default" : "outline"}
                            className={user.is_active ? "bg-green-100 text-green-800" : "text-muted-foreground"}
                          >
                            {user.is_active ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                            {user.is_active ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ActionButtons
                            onEdit={() => handleEditUser(user)}
                            onDisable={() => handleToggleUserStatus(user.id, user.is_active)}
                            onDelete={() => handleDeleteUser(user)}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>

              </Table>
              {usersTotalPages > 1 && (
                <Pagination
                  currentPage={usersPage}
                  totalPages={usersTotalPages}
                  onPageChange={setUsersPage}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card className="border border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg font-semibold text-navy">
                Rôles & Permissions
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher..."
                    value={rolesSearch}
                    onChange={(e) => {
                      setRolesSearch(e.target.value)
                      setRolesPage(1)
                    }}
                    className="pl-10"
                  />
                </div>
                <Button className="bg-navy hover:bg-navy/90" onClick={handleCreateRole}>
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50">
                    <TableHead>Nom du Rôle</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Utilisateurs</TableHead>
                    <TableHead>Permissions</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-center w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingRoles ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">Chargement...</TableCell>
                    </TableRow>
                  ) : paginatedRoles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Aucun rôle trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedRoles.map((role) => (
                      <TableRow key={role.id}>
                        <TableCell className="font-medium text-navy">{role.libelle}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">{role.code}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {/* Compter les utilisateurs avec ce rôle */}
                          {users.filter(u => u.role_id === role.id).length} utilisateurs
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {role.permissions.slice(0, 2).map((perm, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {perm.ressource}
                              </Badge>
                            ))}
                            {role.permissions.length > 2 && (
                              <Badge variant="secondary" className="text-xs bg-gold/10 text-gold">
                                +{role.permissions.length - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={role.is_active ? "default" : "outline"}
                            className={role.is_active ? "bg-green-100 text-green-800" : "text-muted-foreground"}
                          >
                            {role.is_active ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                            {role.is_active ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ActionButtons
                            onEdit={() => handleEditRole(role)}
                            onDisable={() => handleToggleRoleStatus(role.id, role.is_active)}
                            onDelete={() => handleDeleteRole(role)}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>

    

              </Table>
              {rolesTotalPages > 1 && (
                <Pagination
                  currentPage={rolesPage}
                  totalPages={rolesTotalPages}
                  onPageChange={setRolesPage}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Departements Tab */}
        <TabsContent value="departements" className="space-y-4">
          <Card className="border border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-lg font-semibold text-navy">
                Liste des Départements
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher..."
                    value={departmentsSearch}
                    onChange={(e) => {
                      setDepartmentsSearch(e.target.value)
                      setDepartmentsPage(1)
                    }}
                    className="pl-10"
                  />
                </div>
                <Button className="bg-navy hover:bg-navy/90" onClick={handleCreateDepartment}>
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50">
                    <TableHead>Département</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Responsable</TableHead>
                    <TableHead>Effectif</TableHead>
                    <TableHead>Budget Alloué</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-center w-32">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingDepartments ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">Chargement...</TableCell>
                    </TableRow>
                  ) : paginatedDepartments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        Aucun département trouvé
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedDepartments.map((dept) => (
                      <TableRow key={dept.id}>
                        <TableCell className="font-medium text-navy">{dept.nom}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">{dept.code}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {/* Trouver le responsable - à adapter selon votre logique */}
                          N/A
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {users.filter(u => u.departement_id === dept.id).length} agents
                        </TableCell>
                        <TableCell className="font-medium text-navy">
                          {dept.plafond_alloue.toLocaleString('fr-FR')} FCFA
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={dept.is_active ? "default" : "outline"}
                            className={dept.is_active ? "bg-green-100 text-green-800" : "text-muted-foreground"}
                          >
                            {dept.is_active ? <Check className="w-3 h-3 mr-1" /> : <X className="w-3 h-3 mr-1" />}
                            {dept.is_active ? "Actif" : "Inactif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ActionButtons
                            onEdit={() => handleEditDepartment(dept)}
                            onDisable={() => handleToggleDepartmentStatus(dept.id, dept.is_active)}
                            onDelete={() => handleDeleteDepartment(dept)}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>

              </Table>
              {departmentsTotalPages > 1 && (
                <Pagination
                  currentPage={departmentsPage}
                  totalPages={departmentsTotalPages}
                  onPageChange={setDepartmentsPage}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modales de formulaires */}
      <DepartmentForm
        open={departmentFormOpen}
        onOpenChange={setDepartmentFormOpen}
        onSubmit={handleSubmitDepartment}
        department={editingDepartment}
        isLoading={formLoading}
      />

      <RoleForm
        open={roleFormOpen}
        onOpenChange={setRoleFormOpen}
        onSubmit={handleSubmitRole}
        role={editingRole}
        isLoading={formLoading}
      />

      <UserForm
        open={userFormOpen}
        onOpenChange={setUserFormOpen}
        onSubmit={handleSubmitUser}
        user={editingUser}
        roles={roles}
        departments={departments}
        isLoading={formLoading}
      />

      {/* Dialogue de confirmation de suppression */}
      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-navy">{deleteDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>{deleteDialog.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteDialog.onConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
