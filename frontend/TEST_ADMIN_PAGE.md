# Guide de Test - Page Administration

## 🧪 Scénarios de Test

### 1. Test de Création de Département

#### Étapes :
1. Accéder à `/admin`
2. Cliquer sur l'onglet "Départements"
3. Cliquer sur le bouton "Ajouter" (bleu navy)
4. Remplir le formulaire :
   - **Code** : `IT` (en majuscules)
   - **Nom** : `Direction des Technologies de l'Information`
   - **Plafond alloué** : `50000000`
5. Cliquer sur "Créer"

#### Résultat Attendu :
- ✅ Modale se ferme automatiquement
- ✅ Toast vert de succès apparaît en haut à droite
- ✅ Le nouveau département apparaît dans la liste
- ✅ Les données sont correctement affichées

---

### 2. Test de Modification de Département

#### Étapes :
1. Dans la liste des départements
2. Cliquer sur l'icône "Crayon" (Éditer) d'un département
3. Modifier le nom ou le plafond
4. Cliquer sur "Mettre à jour"

#### Résultat Attendu :
- ✅ Modale se ferme
- ✅ Toast de succès "Département modifié avec succès"
- ✅ Les modifications sont visibles dans la liste

---

### 3. Test de Suppression de Département

#### Étapes :
1. Cliquer sur l'icône "Poubelle" (rouge) d'un département
2. Lire le message de confirmation
3. Cliquer sur "Supprimer" (bouton rouge)

#### Résultat Attendu :
- ✅ Dialogue de confirmation s'affiche
- ✅ Message personnalisé avec le nom du département
- ✅ Après confirmation : toast de succès
- ✅ Le département disparaît de la liste

---

### 4. Test d'Activation/Désactivation

#### Étapes :
1. Cliquer sur l'icône "Interdiction" (orange) d'un département actif
2. Observer le changement de statut

#### Résultat Attendu :
- ✅ Toast "Statut modifié"
- ✅ Badge passe de "Actif" (vert) à "Inactif" (gris)
- ✅ Icône change (Check → X)

---

### 5. Test de Création de Rôle

#### Étapes :
1. Onglet "Rôles & Permissions"
2. Cliquer sur "Ajouter"
3. Remplir :
   - **Code** : `COMPTABLE`
   - **Libellé** : `Responsable Comptable`
4. Cliquer sur "Créer"

#### Résultat Attendu :
- ✅ Toast de succès
- ✅ Nouveau rôle dans la liste
- ✅ Badge avec le code affiché

---

### 6. Test de Création d'Utilisateur

#### Étapes :
1. Onglet "Utilisateurs"
2. Cliquer sur "Ajouter"
3. Remplir :
   - **Nom complet** : `Marie Dupont`
   - **Email** : `marie.dupont@example.com`
   - **Mot de passe** : `password123`
   - **Rôle** : Sélectionner un rôle
   - **Département** : Sélectionner un département (optionnel)
4. Cliquer sur "Créer"

#### Résultat Attendu :
- ✅ Toast de succès
- ✅ Utilisateur apparaît dans la liste
- ✅ Rôle et département affichés correctement

---

### 7. Test de Modification d'Utilisateur

#### Étapes :
1. Cliquer sur "Éditer" pour un utilisateur
2. Modifier le nom ou l'email
3. **Laisser le mot de passe vide** (ne pas modifier)
4. Cliquer sur "Mettre à jour"

#### Résultat Attendu :
- ✅ Modifications enregistrées
- ✅ Mot de passe non modifié (si laissé vide)
- ✅ Toast de succès

---

### 8. Test de Recherche

#### Étapes :
1. Dans n'importe quel onglet
2. Taper dans la barre de recherche
3. Observer le filtrage en temps réel

#### Résultat Attendu :
- ✅ Liste filtrée instantanément
- ✅ Recherche fonctionne sur plusieurs champs (nom, code, email, etc.)
- ✅ Pagination se réinitialise à la page 1

---

### 9. Test de Pagination

#### Étapes :
1. Si plus de 5 éléments dans une liste
2. Cliquer sur les boutons de pagination
3. Naviguer entre les pages

#### Résultat Attendu :
- ✅ Affichage de 5 éléments par page
- ✅ Boutons "Précédent" et "Suivant" fonctionnels
- ✅ Numéros de page cliquables
- ✅ Page actuelle en surbrillance (navy)

---

### 10. Test de Validation des Formulaires

#### Étapes :
1. Ouvrir une modale de création
2. Essayer de soumettre avec des champs vides
3. Essayer avec des données invalides (email mal formé, etc.)

#### Résultat Attendu :
- ✅ Messages d'erreur sous les champs
- ✅ Bouton "Créer" reste actif mais validation bloque
- ✅ Messages d'erreur clairs et en français

---

## 🐛 Tests d'Erreurs

### Test 1 : Erreur API (Backend éteint)
1. Arrêter le backend
2. Essayer de créer un département
3. **Attendu** : Toast rouge avec message d'erreur

### Test 2 : Doublon (Code existant)
1. Créer un département avec code "IT"
2. Essayer de créer un autre avec le même code
3. **Attendu** : Toast d'erreur du backend

### Test 3 : Annulation de Suppression
1. Cliquer sur "Supprimer"
2. Cliquer sur "Annuler" dans le dialogue
3. **Attendu** : Rien ne se passe, élément toujours présent

---

## 📊 Checklist Complète

### Départements
- [ ] Création
- [ ] Modification
- [ ] Suppression
- [ ] Activation/Désactivation
- [ ] Recherche
- [ ] Pagination

### Rôles
- [ ] Création
- [ ] Modification
- [ ] Suppression
- [ ] Activation/Désactivation
- [ ] Recherche
- [ ] Pagination

### Utilisateurs
- [ ] Création
- [ ] Modification (avec mot de passe)
- [ ] Modification (sans mot de passe)
- [ ] Suppression
- [ ] Activation/Désactivation
- [ ] Recherche
- [ ] Pagination

### UI/UX
- [ ] Toasts de succès
- [ ] Toasts d'erreur
- [ ] Modales s'ouvrent/ferment correctement
- [ ] Dialogues de confirmation
- [ ] États de chargement (spinners)
- [ ] Responsive design

---

## 🎯 Critères de Succès

✅ **Toutes les opérations CRUD fonctionnent**
✅ **Notifications toast apparaissent correctement**
✅ **Validation des formulaires fonctionne**
✅ **Dialogues de confirmation s'affichent**
✅ **Pas d'erreurs dans la console**
✅ **Design cohérent et moderne**
✅ **Expérience utilisateur fluide**

---

## 🚀 Commandes Utiles

```bash
# Démarrer le frontend
cd frontend
npm run dev

# Démarrer le backend
cd backend
uvicorn main:app --reload

# Vérifier les erreurs TypeScript
cd frontend
npm run build
```

---

## 📝 Notes

- Les toasts disparaissent automatiquement après quelques secondes
- Le bouton de fermeture (X) est disponible sur chaque toast
- Les modales peuvent être fermées en cliquant en dehors ou sur le X
- La pagination n'apparaît que s'il y a plus de 5 éléments
- La recherche est insensible à la casse
