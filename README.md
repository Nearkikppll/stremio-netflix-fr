# Netflix France — add-on Stremio

Cet add-on affiche deux catalogues Stremio :
- Netflix France — Films
- Netflix France — Séries

Chaque fiche propose le lien **Ouvrir sur Netflix**, qui ouvre la recherche du titre sur Netflix. L'add-on ne fournit pas de flux vidéo et ne contourne pas l'abonnement Netflix.

## 1. Obtenir une clé TMDB

1. Crée un compte sur https://www.themoviedb.org/.
2. Dans les paramètres de ton compte, ouvre la section API et demande une clé API.
3. Copie le **API Read Access Token** (le long jeton Bearer), pas la clé v3.

TMDB fournit les informations de catalogue. La disponibilité peut changer selon les droits de diffusion et la région.

## 2. Démarrer l'add-on

Installe Node.js 18 ou plus récent, puis dans le dossier du projet :

```bash
# Windows PowerShell
$env:TMDB_API_TOKEN="COLLE_TON_JETON_ICI"
npm start
```

Ou sur macOS/Linux :

```bash
TMDB_API_TOKEN="COLLE_TON_JETON_ICI" npm start
```

Le manifeste sera disponible à :
`http://localhost:7000/manifest.json`

## 3. Installer dans Stremio

Stremio doit pouvoir accéder à l'adresse du serveur. Pour un test sur le même ordinateur :
1. Lance le serveur.
2. Ouvre `http://localhost:7000/manifest.json` dans ton navigateur.
3. Dans Stremio, ouvre la page d'installation d'add-on et colle l'URL du manifeste si ton client le permet.

Pour utiliser l'add-on sur un autre appareil ou en dehors de ton réseau, il faut héberger le serveur sur un service compatible et utiliser une URL HTTPS publique. `localhost` ne fonctionnera pas depuis un autre appareil.

## Notes

- Région configurée : **France (FR)**.
- Fournisseur Netflix TMDB : identifiant 8.
- Le catalogue dépend des données et filtres de TMDB ; il peut y avoir des différences avec l'application Netflix.
- Le lien ouvre une recherche Netflix plutôt qu'une URL de lecture directe, car les liens de lecture nécessitent une session et les droits du compte.
- Ne publie jamais ton jeton TMDB dans un dépôt public.
