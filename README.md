# Collaborative Commuting

Plateforme de covoiturage collaborative avec communication P2P (WebRTC).

## Description

Application de covoiturage permettant aux utilisateurs de proposer et rechercher des trajets en temps réel avec communication pair-à-pair (P2P) via PeerJS.

## Architecture

- **Backend**: NestJS + MongoDB + PeerJS Server
- **Frontend Mobile**: React Native (Expo) + TypeScript
- **Frontend Web**: (À venir)

## Installation

### Prérequis

- Node.js 16+ et npm/yarn
- MongoDB
- Android Studio (pour émulateur Android) ou appareil physique
- Expo Go app (pour tests sur appareil réel)

## Mobile (React Native)

### Installation

```bash
cd mobile
yarn install
```

### Configuration

Créer un fichier `.env` basé sur `.env.example` :

```bash
cp .env.example .env
```

**Note**: Pour Android emulator, utilisez `http://10.0.2.2:5000/api` au lieu de `localhost` si ça marche pas

### Lancement

```bash
# Démarrer le serveur de développement
yarn start

# Ou directement sur Android
yarn android

# Ou sur iOS
yarn ios
```

## Backend (NestJS)

### Installation

```bash
cd backend
npm install
# ou
yarn install
```

### Configuration

Créer un fichier `.env` basé sur `.env.example` :

```bash
cp .env.example .env
```

### Lancement

```bash
# Mode développement
npm run start:dev
# ou
yarn start:dev

# Mode production
npm run build
npm run start:prod
```

Le serveur démarre sur `http://localhost:5000`

Le serveur PeerJS démarre sur le port `9000`

## Technologies

### Backend

- NestJS
- MongoDB + Mongoose
- JWT (Passport)
- PeerJS Server
- WebSocket

### Mobile

- React Native 0.81
- Expo SDK ~54
- TypeScript
- React Navigation v7
- Axios
- PeerJS Client
- AsyncStorage
