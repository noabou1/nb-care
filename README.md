# NB Care MVP

Première version testable de l'application NB Care.

## Fonctions incluses
- Profils familiaux
- Médicaments et horaires
- Rendez-vous médicaux
- Tableau de bord
- Suivi indicatif du cycle
- Sauvegarde locale
- Fonctionnement hors ligne après première ouverture
- Installation comme application PWA
- Notifications simples lorsque l'application est ouverte

## Installation locale
Ouvrez le dossier avec un petit serveur local, par exemple :
python -m http.server 8000

Puis ouvrez :
http://localhost:8000

## Publication sur GitHub Pages
1. Créez un nouveau dépôt.
2. Ajoutez tous les fichiers.
3. Activez GitHub Pages dans Settings > Pages.
4. Choisissez la branche main.

## Limite actuelle importante
Les notifications programmées lorsque l'application est totalement fermée nécessitent une solution serveur ou une application mobile native avec notifications locales. Cette version est un prototype fonctionnel pour valider l'interface et les besoins.
