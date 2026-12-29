# Profil local de la Division Chiffre

Au QG, choisir **Modifier le profil**. L’indicatif et l’avatar sont prévisualisés ensemble. **Enregistrer** confirme les deux changements. **Annuler** laisse la sauvegarde intacte. Le choix apparaît dans le prologue L’œil de papier et dans le fichier de [transfert de partie](SAUVEGARDES.md).

![Modification du profil](../audit/captures/jc-card.jpg)
![Billet dans le prologue](../audit/captures/jc-profileTrain.jpg)

## Règles proposées pour la campagne I

|Missions distinctes terminées|Grade|
|---:|---|
|0|Recrue|
|1 à 4|Agent|
|5 à 9|Analyste|
|10 à 14|Spécialiste|
|15|Chef de cellule|

Une mission rejouée ne compte qu’une fois. Les grades ne modifient ni le déblocage des énigmes ni les droits du joueur. Ils sont recalculés à partir des missions connues après restauration. Le matricule est une référence locale dérivée de la date de recrutement. Il peut être identique pour deux profils et ne doit servir ni de preuve d’identité ni d’identifiant serveur.

Les quatre emblèmes vectoriels sont dessinés dans Emblem.tsx. Un dossier V1 sans avatar affiche le Hibou sans réécriture obligatoire de son identité. Les exports contenant le nouveau champ facultatif agent.avatar sont destinés aux versions qui le reconnaissent. Une ancienne version de l’importateur peut les refuser. Le transfert distant est disponible sur [les instances avec comptes](../api/COMPTES.md).
