#  Instructions d'installation

## Problème d'installation automatique

Si `npm install` échoue, suivez ces étapes:

### Option 1: Installer les dépendances une par une

```bash
cd collaborative-commuting-front

# Installer React et React-DOM
npm install react@18.3.1 react-dom@18.3.1

# Installer Vite et les outils de build
npm install -D vite@5.4.3 @vitejs/plugin-react@4.3.1

# Installer React Router
npm install react-router-dom@6.26.0

# Installer Axios
npm install axios@1.7.7

# Installer TanStack Query
npm install @tanstack/react-query@5.56.2

# Installer Zustand
npm install zustand@4.5.5

# Installer date-fns
npm install date-fns@3.6.0

# Installer Tailwind CSS
npm install -D tailwindcss@3.4.10 postcss@8.4.45 autoprefixer@10.4.20

# Installer ESLint et plugins
npm install -D eslint@8.57.0 eslint-plugin-react@7.35.0 eslint-plugin-react-hooks@4.6.2 eslint-plugin-react-refresh@0.4.11

# Installer les types TypeScript
npm install -D @types/react@18.3.5 @types/react-dom@18.3.0
```

### Option 2: Utiliser --force

```bash
npm install --force
```

### Option 3: Nettoyer le cache npm

```bash
npm cache clean --force
npm install --legacy-peer-deps
```

### Option 4: Utiliser yarn ou pnpm

```bash
# Avec yarn
yarn install

# Ou avec pnpm
pnpm install
```

## Après l'installation

```bash
# Lancer l'application
npm run dev
```

L'application sera accessible sur http://localhost:3000

## Vérifier l'installation

Après l'installation, vérifiez que tous les packages sont installés:

```bash
npm list --depth=0
```

Vous devriez voir tous les packages listés dans package.json.

## En cas de problème

1. **Espace disque insuffisant**: Libérez de l'espace
2. **Problèmes de réseau**: Vérifiez votre connexion Internet
3. **Version de Node.js**: Assurez-vous d'avoir Node.js v18+ installé
   ```bash
   node --version
   npm --version
   ```

## Contact

Si vous rencontrez des problèmes, consultez:
- La documentation officielle de Vite: https://vitejs.dev/
- La documentation de React: https://react.dev/
- Ou demandez de l'aide à vos collègues de groupe comme notre cas
