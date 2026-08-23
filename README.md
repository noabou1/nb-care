# NB Care v0.2 — PWA

NB Care est un prototype PWA d’assistant santé familial. Cette version sert à valider l’interface, les usages et les fonctions avant une future version mobile native/Flutter.

## Fonctions incluses
- Onboarding de première ouverture
- Tableau de bord du jour avec progression des prises
- Profils familiaux
- Médicaments avec 1 à 3 prises quotidiennes
- Historique des prises
- Diminution automatique du stock lors d’une prise
- Alerte de stock faible
- Report d’un rappel de 10 minutes lorsque l’application reste active
- Rendez-vous médicaux
- Suivi indicatif du cycle avec mode discret
- Résumé pour le médecin (copie / impression-PDF)
- Sauvegarde et restauration JSON
- Sauvegarde locale sur l’appareil
- Fonctionnement hors ligne après première ouverture
- Installation comme PWA
- Notifications simples lorsque l’application est ouverte

## Installation locale
```bash
python -m http.server 8000
```
Puis ouvrir `http://localhost:8000`.

## GitHub Pages
1. Placer les fichiers à la racine du dépôt.
2. Commit + push sur `main`.
3. Dans **Settings > Pages**, publier depuis la branche `main`.
4. Après une mise à jour, faire un rechargement forcé si l’ancien cache apparaît.

## Données et confidentialité
Cette version stocke les données dans `localStorage`. C’est adapté au prototype mais pas à une version finale manipulant durablement des données de santé. Une version de production devra prévoir un stockage local chiffré, une authentification/verrouillage et une politique de confidentialité adaptée.

## Limite importante des notifications
Une PWA web ne garantit pas les rappels locaux programmés lorsque l’application est totalement fermée. NB Care v0.2 permet de valider l’expérience. Pour la version 1.0, une application Flutter avec notifications locales natives est recommandée.
