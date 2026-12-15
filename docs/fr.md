# Ridwell

Collectes Ridwell de recyclage et de déchets spéciaux (États-Unis) : date, catégories et statut de la prochaine collecte, avec déclencheurs de scène et widget.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Ridwell** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur, puis ouvrez l'onglet **Configuration**.

## Configuration

Saisissez l'**e-mail** et le **mot de passe** de votre compte Ridwell (celui de ridwell.com) puis cliquez sur **Tester la connexion**. L'intervalle de rafraîchissement (une heure par défaut) règle la fréquence de lecture de Ridwell. L'intégration utilise le cloud Ridwell : un accès Internet est nécessaire, et le mot de passe ne sert qu'à se connecter à Ridwell.

Ouvrez ensuite l'onglet **Découverte** et ajoutez votre compte : un appareil est créé par compte ayant un abonnement actif. Ses fonctions sont le nombre de jours avant la prochaine collecte, sa date, ses catégories (piles, ampoules, peinture...) et son statut (prévue, ignorée, à confirmer).

## Scènes et tableaux de bord

- **Déclencheurs** : _Nouvelle collecte annoncée_ et _Collecte demain_ (le moment de préparer les bacs). Variables : date, jours avant la collecte, catégories, statut.
- **Actions** : _Participer à la prochaine collecte_, _Ignorer la prochaine collecte_ (elles renvoient le nouveau statut et la date) et _Actualiser les collectes_.
- **Widget** _Prochaine collecte_ : date, jours restants, statut et catégories, avec des boutons pour ignorer ou participer de nouveau et pour actualiser.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-ridwell/issues).
