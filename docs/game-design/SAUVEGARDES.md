# Transférer une partie
Dans **Paramètres → Données**, sélectionner **Exporter**. Copier le fichier JSON sur le second appareil, puis choisir **Importer**. Vérifier l’indicatif et le nombre de missions et de brouillons avant de confirmer **Remplacer ma partie**. Fermer les autres onglets du jeu pendant cette opération.

[Voir la comparaison avant import](../audit/captures/jc-transfer.jpg)

L’import remplace la progression, sans fusion. **Partie précédente** permet de choisir à nouveau la copie locale créée juste avant le dernier remplacement. Une réinitialisation supprime les deux parties. Pour garder plusieurs versions, exporter séparément chaque partie avant toute manipulation.

Le fichier V1 de 2 Mio maximum contient en clair les notes et brouillons, l’identité et les missions. Conserver ce fichier en lieu privé. Aucun transfert réseau n'est nécessaire. Le son, l’affichage et les choix du tutoriel restent propres au navigateur. Une progression importée n’est jamais une preuve de résultat compétitif.

## Recette de la branche feature/portable-progress
Le build, le lint, le contrôle TypeScript, les 51 tests Vitest et les six scénarios Playwright ont réussi localement. Le test de transfert utilise deux contextes Chromium isolés, dont la cible en 320 × 568. Il couvre le refus d’un format inconnu, l’annulation, le remplacement, la persistance après rechargement et le retour en arrière. Les tests unitaires simulent aussi un échec de stockage et une modification concurrente. Les mesures de référence dans le rapport d'audit précèdent cette fonctionnalité. Le nouveau dossier dist/assets représente 1 191 002 octets.
