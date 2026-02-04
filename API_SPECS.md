# 📋 Spécifications API Backend

## Pour le collègue qui développe le Backend

Ce document décrit l'API REST que le frontend attend. Le backend doit implémenter ces endpoints.

## 🔧 Technologies recommandées

- **Node.js** avec **Express.js**
- **MongoDB** avec **Mongoose**
- **JWT** pour l'authentification
- **bcrypt** pour hasher les mots de passe
- **CORS** activé

## 📡 Base URL

```
http://localhost:5000/api
```

---

## 🔐 Authentification

### POST /auth/register
Créer un nouveau compte utilisateur

**Request Body:**
```json
{
  "name": "Jean Dupont",
  "email": "jean@example.com",
  "password": "password123",
  "phone": "+33612345678"
}
```

**Response (201):**
```json
{
  "message": "Utilisateur créé avec succès",
  "user": {
    "_id": "...",
    "name": "Jean Dupont",
    "email": "jean@example.com",
    "phone": "+33612345678",
    "createdAt": "2025-12-05T10:00:00.000Z"
  }
}
```

### POST /auth/login
Se connecter

**Request Body:**
```json
{
  "email": "jean@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "...",
    "name": "Jean Dupont",
    "email": "jean@example.com",
    "phone": "+33612345678",
    "rating": 4.5
  }
}
```

---

## 🚗 Trajets (Rides)

### GET /rides/search
Rechercher des trajets

**Query Parameters:**
- `departure` (string, required): Ville de départ
- `destination` (string, required): Ville d'arrivée
- `date` (string, optional): Date au format YYYY-MM-DD

**Response (200):**
```json
[
  {
    "_id": "...",
    "departure": "Paris",
    "destination": "Lyon",
    "date": "2025-12-10T00:00:00.000Z",
    "time": "08:00",
    "availableSeats": 3,
    "price": 25,
    "description": "Trajet direct sur autoroute",
    "driver": {
      "_id": "...",
      "name": "Jean Dupont",
      "rating": 4.5
    },
    "createdAt": "2025-12-05T10:00:00.000Z"
  }
]
```

### GET /rides
Récupérer tous les trajets (avec pagination optionnelle)

**Response (200):** Array de trajets (même format que /search)

### GET /rides/:id
Récupérer les détails d'un trajet

**Response (200):**
```json
{
  "_id": "...",
  "departure": "Paris",
  "destination": "Lyon",
  "date": "2025-12-10T00:00:00.000Z",
  "time": "08:00",
  "availableSeats": 3,
  "totalSeats": 4,
  "price": 25,
  "description": "Trajet direct sur autoroute",
  "driver": {
    "_id": "...",
    "name": "Jean Dupont",
    "email": "jean@example.com",
    "phone": "+33612345678",
    "rating": 4.5
  },
  "bookings": [
    {
      "user": {...},
      "seats": 1
    }
  ],
  "createdAt": "2025-12-05T10:00:00.000Z",
  "updatedAt": "2025-12-05T10:00:00.000Z"
}
```

### POST /rides
Créer un nouveau trajet (authentification requise)

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "departure": "Paris",
  "destination": "Lyon",
  "date": "2025-12-10",
  "time": "08:00",
  "availableSeats": 4,
  "price": 25,
  "description": "Trajet direct sur autoroute"
}
```

**Response (201):**
```json
{
  "message": "Trajet créé avec succès",
  "ride": { ... }
}
```

### PUT /rides/:id
Modifier un trajet (authentification requise, uniquement le conducteur)

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:** Champs à modifier
```json
{
  "availableSeats": 3,
  "price": 20
}
```

**Response (200):**
```json
{
  "message": "Trajet mis à jour",
  "ride": { ... }
}
```

### DELETE /rides/:id
Supprimer un trajet (authentification requise, uniquement le conducteur)

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Trajet supprimé avec succès"
}
```

### POST /rides/:id/book
Réserver une place (authentification requise)

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "seats": 2
}
```

**Response (200):**
```json
{
  "message": "Réservation effectuée",
  "booking": {
    "_id": "...",
    "ride": "...",
    "user": "...",
    "seats": 2,
    "status": "confirmed"
  }
}
```

### DELETE /rides/:id/book
Annuler une réservation (authentification requise)

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Réservation annulée"
}
```

---

## 👤 Utilisateurs (Users)

### GET /users/:id
Récupérer le profil d'un utilisateur

**Response (200):**
```json
{
  "_id": "...",
  "name": "Jean Dupont",
  "email": "jean@example.com",
  "phone": "+33612345678",
  "bio": "Conducteur depuis 5 ans",
  "rating": 4.5,
  "totalRides": 42,
  "createdAt": "2024-01-15T10:00:00.000Z"
}
```

### PUT /users/:id
Mettre à jour le profil (authentification requise)

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "Jean Dupont",
  "phone": "+33612345678",
  "bio": "Conducteur expérimenté"
}
```

**Response (200):**
```json
{
  "message": "Profil mis à jour",
  "user": { ... }
}
```

### GET /users/:id/rides
Récupérer les trajets d'un utilisateur

**Response (200):** Array de trajets

### GET /users/:id/bookings
Récupérer les réservations d'un utilisateur

**Response (200):**
```json
[
  {
    "_id": "...",
    "ride": {
      "_id": "...",
      "departure": "Paris",
      "destination": "Lyon",
      "date": "2025-12-10T00:00:00.000Z",
      "time": "08:00",
      "driver": {...}
    },
    "seats": 2,
    "status": "confirmed",
    "createdAt": "2025-12-05T10:00:00.000Z"
  }
]
```

### POST /users/:id/rate
Noter un utilisateur (authentification requise)

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "rating": 5,
  "comment": "Excellent conducteur !"
}
```

**Response (200):**
```json
{
  "message": "Note enregistrée",
  "user": {
    "rating": 4.7
  }
}
```

---

## 📦 Modèles de données (MongoDB/Mongoose)

### User Schema
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  phone: String (required),
  bio: String,
  rating: Number (default: 5.0),
  totalRides: Number (default: 0),
  createdAt: Date,
  updatedAt: Date
}
```

### Ride Schema
```javascript
{
  driver: ObjectId (ref: 'User', required),
  departure: String (required),
  destination: String (required),
  date: Date (required),
  time: String (required),
  availableSeats: Number (required),
  totalSeats: Number (required),
  price: Number (required),
  description: String,
  status: String (enum: ['pending', 'confirmed', 'completed', 'cancelled']),
  createdAt: Date,
  updatedAt: Date
}
```

### Booking Schema
```javascript
{
  ride: ObjectId (ref: 'Ride', required),
  user: ObjectId (ref: 'User', required),
  seats: Number (required),
  status: String (enum: ['pending', 'confirmed', 'cancelled']),
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🔒 Middleware d'authentification

```javascript
// Exemple de middleware à implémenter
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  
  if (!token) {
    return res.status(401).json({ message: 'Non autorisé' })
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' })
  }
}
```

---

## ⚠️ Gestion des erreurs

Toutes les erreurs doivent suivre ce format:

```json
{
  "message": "Description de l'erreur",
  "error": "Détails techniques (optionnel en production)"
}
```

### Codes HTTP à utiliser:
- `200` - Succès
- `201` - Créé
- `400` - Requête invalide
- `401` - Non authentifié
- `403` - Non autorisé
- `404` - Non trouvé
- `500` - Erreur serveur

---

## 🧪 Tests recommandés

Utilisez **Postman** ou **Thunder Client** pour tester l'API.

### Exemple de séquence de test:
1. POST /auth/register
2. POST /auth/login (récupérer le token)
3. POST /rides (avec le token)
4. GET /rides/search
5. POST /rides/:id/book (avec le token)

---

## 📝 Variables d'environnement (.env)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/covoiturage
JWT_SECRET=votre_secret_jwt_super_securise
NODE_ENV=development
```

---

## 🚀 Structure backend recommandée

```
backend/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Ride.js
│   │   └── Booking.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── rides.js
│   │   └── users.js
│   ├── middleware/
│   │   └── auth.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── rideController.js
│   │   └── userController.js
│   └── server.js
├── .env
├── package.json
└── README.md
```

---

## ✅ Checklist pour le backend

- [ ] Initialiser le projet Node.js
- [ ] Installer les dépendances (express, mongoose, jsonwebtoken, bcrypt, cors, dotenv)
- [ ] Configurer la connexion MongoDB
- [ ] Créer les modèles User, Ride, Booking
- [ ] Implémenter les routes d'authentification
- [ ] Implémenter les routes de trajets
- [ ] Implémenter les routes utilisateurs
- [ ] Ajouter le middleware d'authentification
- [ ] Configurer CORS
- [ ] Tester tous les endpoints
- [ ] Documenter l'API

**Bon développement ! 🚀**
