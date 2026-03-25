# CovoitHub - Suivi du projet

**Repo :** https://github.com/Master-2-MIAGE-MBDS/tpi-collaborative-commuting
**Project Board :** https://github.com/orgs/Master-2-MIAGE-MBDS/projects/10
**Equipe :** MamitianaRak (Dev 1 - Auth + Rides) / aminox1 (Dev 2 - Chat + Matching)
**Livraison :** 31 mars 2026

---

## Dependances entre modules

```
Auth (FAIT)
    |
    v
Rides  <-- BLOQUANT pour la suite
    |           |
    v           v
  Chat       Matching
```

---

## FAIT (18 issues fermees)

### Auth & Utilisateurs — MamitianaRak + aminox1

| # | Tache | Dev |
|---|-------|-----|
| #1 | Backend: Register + Login + JWT + Guards | MamitianaRak |
| #2 | Backend: Refresh token + Logout | MamitianaRak |
| #3 | Backend: Forgot/Reset password | MamitianaRak |
| #4 | Backend: @Auth() + @CurrentUser() decorators | MamitianaRak |
| #5 | Backend: Logger dans controllers + services | MamitianaRak |
| #6 | Backend: DTOs validation (trim, phone format) | MamitianaRak |
| #7 | Frontend: Pages Login + Register | aminox1 |
| #8 | Frontend: Forgot/Reset password pages | aminox1 |
| #9 | Frontend: AuthContext + ProtectedRoute + intercepteur refresh | aminox1 |
| #10 | Frontend: Zod + react-hook-form + ControlledInput | aminox1 |
| #11 | Frontend: Phone input avec selecteur pays | aminox1 |
| #12 | Mobile: Login + Register screens | MamitianaRak |
| #13 | Mobile: Forgot/Reset password screens | MamitianaRak |
| #14 | Mobile: AuthContext + intercepteur 401 + refresh token | MamitianaRak |
| #15 | Mobile: Phone input + Zod validation | MamitianaRak |
| #16 | Profil utilisateur: CRUD + notation (backend + frontend + mobile) | MamitianaRak |
| #17 | PeerJS: Register/disconnect peers (backend) | MamitianaRak |
| #18 | Gitignore + branding CovoitHub | MamitianaRak |

---

## A FAIRE

### Module Rides — MamitianaRak (priorite haute, debloquer le reste)

> Modele hybride : trajets planifies (BlaBlaCar) + trajets immediats avec GPS (Uber)
> La recherche utilise le texte ET la geolocalisation ($near MongoDB 2dsphere)

| # | Tache | Priorite |
|---|-------|----------|
| #19 | Backend: Schema Ride + index 2dsphere | HAUTE |
| #20 | Backend: Schema Booking + index unique | HAUTE |
| #21 | Backend: DTOs (create, update, search, book) | HAUTE |
| #22 | Backend: RidesService - CRUD + recherche geospatiale | HAUTE |
| #23 | Backend: RidesService - Booking (reserver, annuler, places dispo) | HAUTE |
| #24 | Backend: RidesController - tous les endpoints | HAUTE |
| #25 | Backend: getUserBookings + fix getUserRides (populate) | HAUTE |
| #26 | Frontend: Ajouter isImmediate au formulaire CreateRide | MOYENNE |
| #27 | Frontend: Badge "En route" sur RideCard | MOYENNE |
| #28 | Frontend: Router la page Dashboard | MOYENNE |
| #29 | Mobile: Types + Zod schemas + RideService | HAUTE |
| #30 | Mobile: SearchRidesScreen (remplacer placeholder) | HAUTE |
| #31 | Mobile: CreateRideScreen (remplacer placeholder) | HAUTE |
| #32 | Mobile: RideDetailsScreen + reservation | HAUTE |
| #33 | Mobile: Navigation - stack dans tab Search pour RideDetails | MOYENNE |

### Module Chat — aminox1 (bloque par #19-20)

> Debloque des que le schema Ride existe (#19)
> UI mobile/frontend peut etre preparee en parallele (#38-41)

| # | Tache | Priorite | Bloque par |
|---|-------|----------|------------|
| #34 | Backend: Schema Message | HAUTE | #19 |
| #35 | Backend: MessagesService CRUD + historique | HAUTE | #34 |
| #36 | Backend: MessagesController endpoints | HAUTE | #35 |
| #37 | Backend: Integration PeerJS temps reel + fallback MongoDB | MOYENNE | #36 |
| #38 | Mobile: ChatListScreen | HAUTE | - |
| #39 | Mobile: ChatScreen avec PeerJS | HAUTE | #36 |
| #40 | Frontend: Page Messages | MOYENNE | - |
| #41 | Frontend: ChatBox component | MOYENNE | #40 |

### Module Matching — aminox1 (bloque par #22)

> Necessite des rides existants en base pour les suggestions

| # | Tache | Priorite | Bloque par |
|---|-------|----------|------------|
| #42 | Backend: Algorithme de suggestions (frequence + proximite) | MOYENNE | #22 |
| #43 | Backend: MatchesController endpoints | MOYENNE | #42 |
| #44 | Mobile: Page suggestions | BASSE | #43 |
| #45 | Frontend: Page suggestions | BASSE | #43 |

### Transversal

| # | Tache | Priorite | Assignee |
|---|-------|----------|----------|
| #46 | Notifications push (Expo Notifications) | MOYENNE | aminox1 |
| #47 | Upload photo de profil | BASSE | MamitianaRak |
| #48 | Mobile: Ecran edition profil | MOYENNE | MamitianaRak |
| #49 | Deploiement (backend + frontend) | BASSE | aminox1 |

---

## Milestones

| Milestone | Issues | Deadline | Statut |
|-----------|--------|----------|--------|
| v0.1 - Auth complet | #1-18 | FAIT | Ferme |
| v0.2 - Rides backend | #19-25 | 27 mars | En cours |
| v0.3 - Rides full-stack | #26-33 | 28 mars | A venir |
| v0.4 - Chat | #34-41 | 29 mars | A venir |
| v0.5 - Matching + Polish | #42-49 | 31 mars | A venir |

---

## Endpoints a implimenter (backend)

### Rides
```
GET    /api/rides/search          public
GET    /api/rides                 public
GET    /api/rides/:id             public
POST   /api/rides                 @Auth
PUT    /api/rides/:id             @Auth (owner)
DELETE /api/rides/:id             @Auth (owner)
POST   /api/rides/:id/book        @Auth
DELETE /api/rides/:id/book        @Auth
GET    /api/users/:id/bookings    @Auth
```

### Chat
```
GET    /api/messages/conversation/:userId   @Auth
POST   /api/messages                        @Auth
PUT    /api/messages/:id/read               @Auth
GET    /api/messages/ride/:rideId           @Auth
```

### Matching
```
GET    /api/matching/suggestions   @Auth
```
