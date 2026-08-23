# NB Care v0.6 — PWA

NB Care est un prototype PWA d’assistant santé familial. Cette version sert à valider l’interface, les usages et les fonctions avant une future version mobile native/Flutter.

## Fonctions incluses
- Onboarding de première ouverture
- Tableau de bord du jour avec progression des prises
- Profils familiaux avec allergies et contact d’urgence
- Médicaments avec 1 à 3 prises quotidiennes
- Historique des prises et des prises ignorées
- Indicateur de régularité sur 7 jours
- Diminution automatique du stock lors d’une prise
- Alerte de stock faible
- Report d’un rappel de 10 minutes lorsque l’application reste active
- Rendez-vous médicaux
- Modification des profils, médicaments et rendez-vous existants
- Fiche santé par profil (copie / impression-PDF)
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
Une PWA web ne garantit pas les rappels locaux programmés lorsque l’application est totalement fermée. NB Care v0.6 permet de valider l’expérience. Pour la version 1.0, une application Flutter avec notifications locales natives est recommandée.


## Nouveautés v0.4
- Documents médicaux conservés localement dans IndexedDB (PDF/images, max 8 Mo par fichier).
- Suivi des vaccinations et rappels.
- Mesures santé : tension, glycémie, poids, température et fréquence cardiaque.
- Fiche santé enrichie avec vaccinations et dernières mesures.
- Migration automatique des données v0.3 vers v0.4.

> La sauvegarde JSON n'inclut pas les fichiers médicaux eux-mêmes dans cette version.


## Nouveautés v0.6

- Interface multilingue : français, anglais, arabe et espagnol
- Mise en page RTL automatique pour l’arabe
- Sélecteur de langue dans Réglages
- Tableau de bord intelligent : stock faible, prochain rendez-vous, rappels vaccinaux et dernière mesure
- Recherche globale dans profils, médicaments, rendez-vous, documents et vaccinations
- Historique filtrable par profil, statut et période
- Migration automatique des données v0.4 vers v0.6


## v0.6
- Sélecteur de langue directement dans l’en-tête, à côté des notifications.
- Changement FR / EN / AR / ES depuis n’importe quel écran.
- Le choix est mémorisé et appliqué à toute l’interface après rechargement automatique.
- Arabe : activation automatique du mode RTL.


## v0.6 — consolidation PWA
- Mode senior / accueil simplifié
- Taille de texte Standard, Grande ou Très grande
- Zones tactiles améliorées sur mobile
- Date, slogan et résumé du jour multilingues
- Préparation de la base avant migration Flutter
