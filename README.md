# Samy in Paris

Les adresses de Samy à Paris, toutes testées par lui, sur une carte.

- `npm run dev` : développement
- `npm run build` : build de production (déployé sur Vercel)
- Les adresses sont dans `src/data/places.ts`. L'avis de Samy : `review` (texte) et `rating` (note sur 10).
- Les photos (sites officiels des restaurants, ou illustrations libres) sont dans `public/photos/`, leurs crédits dans `src/data/photos.ts`. Pour une photo de Samy : champ `photo` dans `places.ts`.
- L'ancienne version est dans `legacy/`.

## Comptes

Un utilisateur choisit un pseudo unique et le code qui lui servira à se reconnecter ailleurs (modifiable dans son profil).
`api/account.ts` garde favoris, testées, à tester et notes dans une base Redis (Upstash).

Pour l'activer : Vercel, projet, onglet Storage, créer une base **Upstash for Redis** et la relier au projet
(variables `KV_REST_API_URL` et `KV_REST_API_TOKEN`), puis redéployer.
Les likes sont publics : tout le monde voit leur nombre par enseigne (un par compte), jamais les pseudos.

Sans base, les comptes restent sur l'appareil et s'enregistrent en ligne dès qu'elle existe.
