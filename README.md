# Collaborative Commuting - Frontend

Application React pour la plateforme de covoiturage collaboratif.

## 🚀 Technologies

- **React 18** - Bibliothèque UI
- **Vite** - Build tool et dev server
- **React Router** - Routing
- **Axios** - HTTP client
- **TanStack Query** - Data fetching & caching
- **Zustand** - State management
- **Tailwind CSS** - Styling
- **date-fns** - Date utilities

## 📦 Installation

```bash
npm install
```

## 🏃 Lancement

```bash
# Mode développement
npm run dev

# Build de production
npm run build

# Prévisualiser le build
npm run preview
```

## 📁 Structure du projet

```
src/
├── components/       # Composants réutilisables
│   ├── common/      # Composants génériques (Button, Input, etc.)
│   ├── layout/      # Layout components (Navbar, Footer, etc.)
│   └── rides/       # Composants spécifiques aux trajets
├── pages/           # Pages de l'application
├── services/        # Services API
├── hooks/           # Custom hooks
├── context/         # Contextes React
├── utils/           # Utilitaires
├── config/          # Configuration
└── assets/          # Images, icons, etc.
```

## 🔑 Fonctionnalités principales

- Authentification (Login/Register)
- Recherche de trajets avec filtres
- Création et publication de trajets
- Réservation de places
- Profil utilisateur
- Système de notation
- Messagerie (optionnel)

## 🌐 Variables d'environnement

Copier `.env.example` vers `.env` et configurer:

```
VITE_API_URL=http://localhost:5000/api
```

## 👥 Équipe

Projet développé dans le cadre du TPI MBDS 2025-2026
