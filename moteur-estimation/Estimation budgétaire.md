Estimation budgétaire:



Amélioration: Ajouter NLP à la classification des activité pour la parfaire afin qu'on puisse comprendre l'activité pour mieux classifier, Ajouter NLP pour extraire certains paramètres, on sait déjà les paramètres qu'il nous faut on analyse la phrase pour voir si certains des paramètres y figurer ainsi faire un remplissage automatique par exemple lorsque quelqu'un dit organiser une formation de 30jours pour 2 personnes on ne doit pas encore lui demander combien de jours combien de personnes;







pour les composants et paramètres donner la main à la personne pour qu'il ajouter, retrancher un composant et pour ce dernier(composantes ajouter) faire la recherche dans le répertoire des prix, permettre la mis en place des prix des devis nécessaires( c'est à dire lorsque le devis est nécessaire permettre l'entrée du prix provenant du devis par l'utilisateur) et faire le calcul total en tenant compte des devis.



Evoluer vers une API









Faire une plateforme simple qui va bien sur utiliser les API qui vont faire l'estimation. L'idée est de renseigner toutes les activités du PTBA 2026 sur la plateforme les utilisateurs auront droit à



* avoir une liste de tous les activités, ou  faire une recherche d'activités;
* sélectionner une activité voir les composants et les paramètres proposés par le système (modifier, ajouter, supprimer un composants ou un paramètre);
* ensuite valider les composants et les paramètres après modification;
* voir le prix estimatif de chaque composants(non modifiable) et renseigner le prix réel de chaque composant et le prix réel de toute l'activité;
* remplir les paramètres si nécessaire: proposition de remplissage(ex nombre\_jours = 2)automatique des paramètres par IA à valider ou tout simplement modifier car les paramètres eux mêmes avaient déjà été valider là il suffit de modifier le contenu proposé ou spécifier si nécessaire;
* spécifier la provenance du prix de la composante(liste déroulante avec possibilité de saisie): repertoire, proforma etc.
* spécifier la Méthode de calcul utilisée le système fait une proposition selon la méthode que le système lui meme à utiliser, l'utilisateur peut valider ou inscrire comment il a calculé et mettre le prix définitif de l'activité.
* cliquer sur envoyer.
* créer une nouvelle activité en renseignant son nom, et le processus reprend
* mettre un commentaire (optionnel)



Améliorer le Template, composants et paramètres au fur et à mesure



La base de données se remplit les avec paramètres réel; composantes  réel, prix des composantes estimé prix réel, prix activité estimé et prix réel et provenance du prix de la composante.

En supposant qu'au préalable on a déjà les activités avec ses composantes proposées et paramètres proposés dans la BD.
Création d'une nouvelle ligne pour nouvelles activités, envoyer dans la base de données avec les composantes et paramètres que le système aurait proposés à cet instant là on a besoin de remplir à nouveau la BD



Donc les modifications de l'utilisateur vont nous permettre de mettre les composantes qui ont réellement intervenu dans le budget dans la BD également. On ne renseigne pas au préalable les prix estimatif des composantes dans la base de donnée car il faut que le système s'adapte au fur et à mesure. C'est à dire à l'ajout d'une nouvelle composante il doit estimer, estimer pour les autres composantes aussi et après renvoyer tout cela en base donnée lors de la soumission afin de faire une différence  entre l'estimation du système et le réel. Pour les composantes non présentes dans le repertoire des prix, et dont le prix n'est pas connu ou nécessite un devis mettre null ou vide.



Plateforme à déployer et avoir la main sur les données.

