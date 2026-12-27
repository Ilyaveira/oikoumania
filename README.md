# Oikoumania

Quiz solo d'histoire et de géopolitique : XXᵉ et XXIᵉ siècles, monde entier.

Le nom vient de l'*oikoumenê*, le « monde habité » des Grecs, et de *mania*.

- Partie sans fin : des questions à 4 choix, sans chrono, jusqu'à ce qu'on arrête
- Après chaque réponse, un « Pour aller plus loin » donne le contexte, ses sources en lien et, si besoin, ce qui fait débat
- Une mini carte pour situer le sujet dans le monde
- Des questions liées pour continuer sur le même sujet : avant, comprendre, après
- Un arbre de toutes les questions, qui s'allume au fil des bonnes réponses
- Filtres par période, thème, zone du monde et niveau
- Les questions ratées reviennent en priorité
- Application web installable, jouable hors ligne, sans compte ni publicité ; la progression reste sur l'appareil

## Développement

Aucune compilation ni dépendance. Pour essayer en local : `python3 -m http.server`, puis ouvrir http://localhost:8000.

Vérifier les questions avant chaque commit : `node scripts/valider.mjs`.

À chaque version, incrémenter `V` dans `sw.js` et `APP_V` dans `app.js`.

## Mise en ligne

GitHub Pages, branche `main`, dossier racine : https://ilyaveira.github.io/oikoumania/

Règles de contenu et décisions : [SPEC.md](SPEC.md).
Cartes : Natural Earth (domaine public), via world-atlas.
Police : Bricolage Grotesque, licence SIL OFL (`polices/LICENCE-OFL.txt`).
