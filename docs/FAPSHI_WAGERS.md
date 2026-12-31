# Mises et portefeuille JC

La version locale utilise le service de test Fapshi. Le jeu gratuit reste accessible lorsque le service est désactivé.
Configurer dans `apps/api/.env` les variables de `.env.example`. Utiliser deux services Fapshi, encaissement et versement, avec leurs identifiants de test. Ne jamais utiliser les clés dans le navigateur ou les committer.

- Le système réserve les retraits avant l'appel au prestataire. Une réponse absente ou incertaine donne lieu à un rapprochement, jamais à une nouvelle tentative automatique. Dans la supervision, l’administrateur peut rapprocher une référence Fapshi lorsque son identifiant externe et son montant concordent. Les transactions en attente sont vérifiées périodiquement.
- Le serveur confirme le statut et le montant auprès de Fapshi avant de créditer une recharge ou de restituer un retrait refusé.
- L'hôte propose la mise, les joueurs confirment leur accord, les fonds sont réservés atomiquement au lancement. À la fin, les meilleurs scores se partagent la cagnotte; tous à zéro, remboursement intégral.
- Les résultats et les écritures de gains sont conservés. Une interruption de l'application est suivie d'un nouveau cycle de règlement automatique.
- Fapshi garde des soldes distincts pour les encaissements et les versements. Le service de versement doit être approvisionné dans le tableau de bord.

## Passage au réel

Avant activation, vérifier la conformité de JC au décret camerounais sur les jeux d'argent, le titre d'exploitation et la vérification de l'âge et de l'identité, les limites et réclamations, le rapprochement des opérations incertaines, les frais et la prévention de la fraude. Le jeu actuel est un exercice de César, dont la résolution peut être automatisée : les mises réelles nécessitent des mesures anti-triche adaptées. Le connecteur prend en charge les deux domaines officiels. Le mode réel est fermé par défaut. Après les vérifications, configurer les clés live des deux services dans une base de production distincte, définir `JC_FAPSHI_MODE=live` et `JC_FAPSHI_LIVE_APPROVED=1`. Chaque joueur doit ensuite être habilité par l’administrateur après vérification de son identité, de sa majorité et de la propriété de son numéro Mobile Money. Les portefeuilles de test et réels ne sont pas interchangeables. Aucun paiement réel n’a été exécuté pendant la recette locale.

Sources : [documentation Fapshi](https://docs.fapshi.com/en), [approvisionnement des versements](https://www.fapshi.com/en/help-and-support/how-to-fund-your-payout-service), [décret camerounais](https://www.spm.gov.cm/site/sites/default/files/decret_jeux_hasard.pdf).
