# Bible de jeu et étapes produit
## Cellule de veille
Hélios reste le superviseur du témoin. La conclusion du dossier ARGUS reste inchangée. Trois nouveaux rôles proposés pour les campagnes suivantes, sans attribution rétroactive de la faute.

|Nom et fonction|Personnalité et signature|Motivation et lien joueur|Usage|
|---|---|---|---|
|Alba Njo, dite Veille, opératrice|Observatrice sèche, casque réparé au fil rouge|Retrouver le collègue qui a laissé son poste. Elle demande à l'agent de vérifier ses écoutes.|Faire entendre la différence entre témoin et preuve, revenir sur une phrase après mission.|
|Silas Kern, archiviste|Patient, manche tachée de bleu et fiches perforées|Faire réhabiliter une source mal citée. Confie ses originaux au joueur.|Relier deux campagnes via une pièce contestée, enseigner le carnet sans livrer de solution.|
|Iris Mboa, contrôleuse des habilitations|Pragmatique, lunettes ivoire à branche manquante|Savoir qui a autorisé la sortie d'ARGUS. Interroge l'agent puis lui ouvre les archives.|Opposer deux récits du même événement et justifier les salons à accès limité.|

## Budget de mise en scène
|Niveau|Moments|Règle|
|---|---|---|
|Grand récit|2 introduction, 18 finale|20 s puis 12 s maximum. Une fois, saut et relecture accessibles.|
|Séquence brève|3 recrutement, 5 habilitation, 6 premier QG, 14 adversaires, 19 annonce|1 à 3 s après action. L'annonce est volontaire, l'appariement ne bloque pas un partenaire.|
|Retour immédiat|1 logo, 4 aperçu de personnage, 8 réussite, 9 erreur, 11 grade, 12 décoration|120 à 600 ms. Rester sur le champ en cas d'erreur. Grouper les récompenses sans empiler des fenêtres.|
|Raccord contextuel|7 briefing, 10 débriefing, 13 salon, 15 départ, 16 victoire, 17 défaite|Glissement de dossier 200 ms ou fondu réduit. Départ calé sur l'heure serveur, résultat lisible sans animation.|

## Jalons mesurables
1. Vérifier sur Android bas de gamme et Safari iOS le clavier, le mode économe, la reprise, la lecture sans son et les mises à jour PWA. Observer cinq premières sessions avec consentement.
2. Profils facultatifs, avatars, langues et progression distante. Import volontaire V1 avec aperçu, journal et export. Conserver notes en local. Rendre les récompenses idempotentes et le conflit entre deux appareils explicite.
3. Les [salons privés](SALONS.md) acceptent quatre agents et disposent d’une présence HTTP. Introduire Socket.IO pour la synchronisation du départ et des parties. Arbitrage serveur séparé du contenu solo, reconnexion, limite de fréquence, historique de partie et modération. Ajouter Redis au passage à plusieurs instances et BullMQ aux tâches différées.
4. Après validation du retour en jeu, présence, amis, notifications opt-in, saisons et classements. Authentification et droits par rôle avant toute écriture administrative. Journal d'audit minimal, suppression de compte et métriques consenties.
5. Tester les achats en sandbox exclusivement, avec webhook vérifié et rapprochement. Comparer une campagne additionnelle à des accessoires cosmétiques. Décider du client mobile après mesure du coût réel des limites PWA.
