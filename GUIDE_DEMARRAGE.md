# 🚗 CovoitHub - Frontend

## ✅ Projet initialisé avec succès !

### 📁 Structure du projet

```
collaborative-commuting-front/
├── public/              # Fichiers statiques
├── src/
│   ├── assets/         # Images, icons
│   ├── components/     # Composants React
│   │   ├── common/    # Composants réutilisables (Button, Input, Card, Loading)
│   │   ├── layout/    # Layout (Navbar, Footer, Layout)
│   │   └── rides/     # Composants spécifiques (RideCard, SearchForm)
│   ├── context/       # Context API (AuthContext)
│   ├── pages/         # Pages de l'application
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── SearchRides.jsx
│   │   ├── CreateRide.jsx
│   │   ├── RideDetails.jsx
│   │   ├── Dashboard.jsx
│   │   └── Profile.jsx
│   ├── services/      # Services API
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── rideService.js
│   │   └── userService.js
│   ├── utils/         # Utilitaires
│   ├── config/        # Configuration
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env               # Variables d'environnement
├── package.json
├── vite.config.js
└── tailwind.config.js
```

### 🚀 Étapes suivantes

1. **Installer les dépendances**
   ```bash
   cd collaborative-commuting-front
   npm install
   ```

2. **Lancer l'application**
   ```bash
   npm run dev
   ```
   L'application sera accessible sur http://localhost:3000

3. **Configuration du Backend**
   - Assurez-vous que le backend tourne sur http://localhost:5000
   - Si le port est différent, modifiez `.env`

### 📦 Technologies utilisées

- **React 18** - Bibliothèque UI
- **Vite** - Build tool ultra-rapide
- **React Router** - Navigation
- **Axios** - Requêtes HTTP
- **TanStack Query** - Gestion des données et cache
- **Zustand** - State management
- **Tailwind CSS** - Styling
- **date-fns** - Manipulation de dates

### 🎨 Fonctionnalités implémentées

#### Pages
✅ Accueil avec recherche de trajets  
✅ Authentification (Login/Register)  
✅ Recherche de trajets avec filtres  
✅ Création de trajets  
✅ Détails d'un trajet avec réservation  
✅ Dashboard utilisateur  
✅ Profil utilisateur

#### Composants
✅ Layout avec Navbar et Footer  
✅ Composants UI réutilisables (Button, Input, Card, Loading)  
✅ Cards de trajets  
✅ Formulaire de recherche

#### Services
✅ Service d'authentification  
✅ Service de gestion des trajets  
✅ Service utilisateur  
✅ Intercepteurs Axios pour les tokens

### 🔧 Personnalisation

#### Modifier les couleurs
Éditez `tailwind.config.js`:
```js
theme: {
  extend: {
    colors: {
      primary: { ... }
    }
  }
}
```

#### Ajouter des routes
Éditez `src/App.jsx`:
```jsx
<Route path="/nouvelle-route" element={<NouveauComposant />} />
```

### 📝 À faire pour vos collègues

**Backend (collègue 1):**
- API REST avec Express.js/Node.js
- MongoDB pour la base de données
- Endpoints: /auth, /rides, /users, /bookings
- Authentication JWT

**Mobile (collègue 2):**
- Application React Native
- Utiliser la même API REST
- Fonctionnalités similaires au front-end web

### 🐛 Développement

```bash
# Lancer en mode dev
npm run dev

# Build de production
npm run build

# Prévisualiser le build
npm run preview

# Linter
npm run lint
```

### 📚 Documentation API attendue

Le frontend s'attend à ces endpoints:

**Auth:**
- POST /api/auth/register
- POST /api/auth/login

**Rides:**
- GET /api/rides/search?departure=...&destination=...&date=...
- GET /api/rides
- GET /api/rides/:id
- POST /api/rides
- PUT /api/rides/:id
- DELETE /api/rides/:id
- POST /api/rides/:id/book
- DELETE /api/rides/:id/book

**Users:**
- GET /api/users/:id
- PUT /api/users/:id
- GET /api/users/:id/rides
- GET /api/users/:id/bookings
- POST /api/users/:id/rate

### 🎯 Prochaines améliorations possibles

- [ ] Système de notifications en temps réel
- [ ] Messagerie entre utilisateurs
- [ ] Intégration Google Maps
- [ ] Paiement en ligne
- [ ] Upload de photo de profil
- [ ] Historique des trajets
- [ ] Système d'avis et commentaires détaillés
- [ ] Mode sombre
- [ ] Internationalisation (i18n)
- [ ] PWA (Progressive Web App)

### ❓ Besoin d'aide ?

Consultez la documentation:
- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Router](https://reactrouter.com/)

---

**Bon développement ! 🚀**
