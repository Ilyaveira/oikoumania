# Oikoumania : règles et décisions

## Décisions d'Apolline
- Nom : Oikoumania. Mode solo. Langue : français.
- Partie sans fin (27/12/2026, à la place des 10 questions du prototype) : les questions s'enchaînent, « Arrêter » mène au bilan. Toutes les questions sont posées avant qu'une revienne. Seule la révision des erreurs a une fin. « Précédent » rouvre les questions déjà répondues de la partie, réponse affichée et non modifiable.
- Questions liées (27/12/2026) : depuis « Pour aller plus loin », on peut continuer sur le même sujet avec une question plus précise ou qui ajoute du contexte (ce qui précède, les responsabilités, les suites jusqu'à aujourd'hui).
- L'arbre (27/12/2026) : la progression se voit comme un immense arbre de questions reliées, dans l'esprit de l'arbre de talents de Path of Exile.
- Vérification croisée (27/12/2026) : Wikipédia est acceptée, mais chaque question a au moins une source hors Wikipédia, consultée. Le validateur le contrôle.
- Mini cartes (27/12/2026) : chaque réponse montre où se passe le sujet dans le monde.
- C'est avant tout un jeu de quiz ; chaque question est suivie d'un petit « Pour aller plus loin » qui donne du contexte.

- Sujets clés au niveau du monde (31/12/2026) : le tirage au hasard ne sert que des sujets utiles pour comprendre le monde et les relations internationales. Les autres restent dans l'arbre et les pistes (voir « Tirage »).

## Cadrage proposé (à confirmer par Apolline)
- Questions à 4 choix, sans chrono.

## Classement
Chaque question a **une seule** période, un seul thème, une seule zone et un seul niveau (`taxonomie.json`).

- **Période** : l'année de l'événement demandé (`annee`). Pour un conflit ou une crise longue, l'année citée dans la question.
- **Thème** : ce que la question demande de savoir, pas tout le sujet. Si deux thèmes conviennent, prendre le premier de cette liste :
  1. `sciences` : sciences, espace, climat et environnement
  2. `economie` : monnaie, commerce, énergie, ressources, famines
  3. `droits` : droits civiques, discriminations, crimes de masse
  4. `independances` : naissance d'États, annexions, tracé des frontières
  5. `conflits` : guerres, batailles, crises militaires, accords de paix
  6. `diplomatie` : organisations internationales, alliances, relations entre États
  7. `regimes` : révolutions, coups d'État, dirigeants, réformes politiques
- **Zone** : le lieu de l'événement ; `monde` si la question porte sur plusieurs zones. La Russie et l'URSS vont dans `europe`, la Turquie et l'Iran dans `mena`, l'Afghanistan dans `asie-sud`.
- **Niveau** : joueur de référence né dans les années 90 en France, culture moyenne (le même que pour Listo). Facile : il connaît la réponse. Normale : il peut la retrouver ou l'éliminer. Difficile : sujet pointu pour lui. À l'écran, le niveau est une étiquette avec une jauge à trois barres, séparée du thème.

## Contenu
- Aucun fait de mémoire : chaque affirmation de la question et du contexte vient d'une source citée.
- `verification` : `page` si la page a été consultée, `extrait` si seul l'extrait d'un moteur de recherche l'a été (affiché « page non relue » dans le jeu).
- Préférer une source institutionnelle ou universitaire ; Wikipédia est acceptée en complément, jamais seule. Une source officielle d'un État reflète son point de vue : croiser sur les sujets sensibles.
- Énoncé compréhensible seul (demande d'Apolline, 27/12/2026) : on peut arriver sur une question par le tirage, l'arbre ou un lien. Nommer le pays, l'événement et l'époque (« le partage de l'Empire britannique des Indes », pas « la partition »).
- Toujours nommer la guerre ou le conflit dont on parle (demande d’Apolline, 27/12/2026) : « la Seconde Guerre mondiale », jamais « la guerre » ou « cette guerre » seuls. Vaut pour l’énoncé, le contexte, le débat et l’intitulé des liens. Seule exception : le nom vient d’être donné dans la même phrase ou la précédente, ou le nommer donnerait la réponse.
- Fourchettes : donner les deux bornes quand les bilans varient.
- `debat` : à remplir quand les faits, les causes ou le statut juridique sont contestés. Attribuer chaque position, sans trancher à la place du lecteur, mais sans mettre un fait établi au rang d'opinion.
- Vocabulaire simple et neutre ; contexte de 2 à 4 phrases.
- Mauvaises réponses : plausibles, sans ambiguïté possible avec la bonne.
- Faits qui peuvent changer (nombre de membres, zone euro…) : écrire la date dans le texte.

## Tirage (`hors_tirage`)
- Une question est tirée au hasard si son sujet remplit au moins un critère : (a) il a changé les relations entre États ou l'ordre d'une région (guerre, traité, alliance, indépendance, frontière) ; (b) il a eu des effets ou un écho bien au-delà de son pays (idées, droits, économie, sciences, crimes de masse) ; (c) il est nécessaire pour comprendre un enjeu mondial actuel.
- Sinon, `"hors_tirage": true` : elle ne sort ni avec « Jouer », ni avec « Jouer une question de cette zone ». On y arrive par une piste ou en la choisissant dans l'arbre. « Revoir mes erreurs » la repose si elle a été ratée.
- La France suit la même règle que les autres pays. Contre-exemple signalé par Apolline : `langue-bengali-1952`.
- Une date clé (`repere`) d'un programme scolaire national peut être hors tirage.
- Le classement est un jugement, pas un fait sourcé : il se change question par question.
- Pour les ajouts, écrire d'abord des sujets qui remplissent un critère.

## Questions liées (`liens`)
- Trois types, un seul par lien (choix d'Apolline, 27/12/2026) : `avant` (en amont : origines, précédents), `apres` (en aval : conséquences, jusqu'à aujourd'hui), `ailleurs` (« Ailleurs dans le monde » : même phénomène dans un autre pays, seulement si le parallèle éclaire). Le type se lit par rapport à la question de départ.
- Même sujet : une simple ressemblance de thème ne suffit pas. Contre-exemple signalé par Apolline : des excuses aux Aborigènes d'Australie vers les harkis d'Algérie.
- `texte` : écrit pour ce lien précis, dans chaque sens. Il montre en quoi la question visée éclaire la question affichée (« Avant ces excuses, qu'avait reconnu la justice australienne ? »). Il peut donc dire « cette guerre » ou « dix ans plus tard ».
- `texte` ne donne pas la réponse de la question visée, même par le sens. Contre-exemple : « Quand la Chine est-elle devenue communiste ? » pour « Que proclame Mao le 1er octobre 1949 ? ». Le relire à côté des 4 choix de la question visée. Le validateur ne repère que les mots communs.
- Chaque question a au moins un lien : le validateur refuse une question isolée (demande d'Apolline, 27/12/2026).
- Une piste déjà suivie dans la partie reste proposée, après les autres et marquée « déjà répondue » : elle rouvre la question avec sa réponse. Une question n’est donc jamais sans suite (demande d’Apolline, 27/12/2026).
- Un lien va dans les deux sens, avec deux textes différents.
- Les trois premiers liens sont visibles d'emblée (dans chaque type, le plus proche dans le temps passe devant) : y mettre si possible un lien de chaque type. Les suivants sont repliés.
- Ne relier que des sujets qui s'éclairent vraiment. Si aucune question ne convient, en écrire une.
- Penser aux liens entre zones (colonisation, guerres, migrations), pas seulement à l'intérieur d'une zone.
- Modèle à suivre : `partition-indes` et `pardon-2008`.

## Mini carte (`carte.js`, `carte.json`)
- Champ `carte` : `pays` (codes ISO à 3 lettres, colorés) et `lieux` (`[longitude, latitude, nom]`, un point). `texte` remplace la légende si besoin. Pas de carte pour un sujet sans lieu (génome, vaccins à ARN).
- Coordonnées : vérifier que le point tombe dans le bon pays. Le cadrage, les étiquettes et le médaillon du monde sont calculés.
- Tracés : Natural Earth 1:50 000 000 (domaine public), via world-atlas, simplifiés. Frontières **actuelles**, même pour un événement ancien : la légende le dit.
- Écart assumé avec Natural Earth : la Crimée est dessinée avec l'Ukraine, comme dans la résolution 68/262 de l'Assemblée générale de l'ONU. Le Sahara occidental, la Palestine, le Kosovo, Taïwan, le Somaliland et Chypre du Nord ont leur propre tracé, sans que le jeu prenne position sur leur statut.

## L'arbre (`arbre.js`)
- Demande d'Apolline (27/12/2026) : un arbre lisible, pas un enchevêtrement. On ne montre donc pas tous les liens en même temps.
- Trois tailles de billes (demande d'Apolline, 27/12/2026). Grande : zone du monde. Moyenne : question repère. Petite : toutes les autres questions.
- Repère = date clé (demande d'Apolline, 27/12/2026), marquée `"repere": true`. Les dates clés viennent des programmes scolaires d'histoire de grands pays de chaque zone ; les programmes choisissent les dates, les faits gardent leurs propres sources. Les autres questions sont des annexes.
- Une zone sans date clé marquée garde un choix par calcul : la question liée au plus grand nombre de questions pas encore rattachées, puis la suivante, jusqu'à au moins une question sur cinq.
- Le long d'une branche, les repères vont du plus ancien au plus récent. Deux repères qui se suivent ne sont pas forcément liés.
- Une petite bille tient à un repère, ou à une autre petite, par un lien (trait net). Sans lien dans sa zone, elle se rattache au repère le plus proche dans le temps (trait discret).
- Quand on touche une question, tous ses `liens` apparaissent en blanc, y compris vers les autres zones, et le reste s'efface. Quand on touche une zone, on peut y jouer une question.
- États : à découvrir, à portée (liée à une question réussie), réussie, à revoir. Un trait s'allume quand ses deux bouts sont réussis.
- La fiche d'une question réussie montre le contexte et les questions liées, comme juste après une réponse.
- Aucune question n'est verrouillée. L'année et l'énoncé d'une question jamais vue ne sont pas montrés : l'année peut être la réponse.
- Le placement est calculé à partir des questions : rien à saisir à la main quand on en ajoute.

## Format d'une question (`questions.json`)
`id`, `annee`, `periode`, `theme`, `zone`, `niveau` (1 à 3), `repere` (facultatif, `true` pour une date clé), `hors_tirage` (facultatif, `true`), `question`, `choix` (4, **la bonne réponse en premier**, l'ordre est mélangé dans le jeu), `contexte`, `debat` (facultatif), `carte` (facultatif), `liens` (au moins un : `type`, `id`, `texte`), `sources` (`titre`, `editeur`, `url`, `verification`, `consulte`).

`node scripts/valider.mjs` contrôle ce format. Le fichier garde un retrait de 1 espace et les accents en clair.
