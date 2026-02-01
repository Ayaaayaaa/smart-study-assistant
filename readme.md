# 🎓 Smart Study Assistant
### Projet HCI / HSI — ENSEEIHT (N7) / Groupe I 

> **Un système interactif distribué d'entraînement pédagogique (QCM), implémenté via plusieurs agents Ingescape en Node.js avec une interface Web locale.**

---
> By:  *Moukil Aya* - *Mbarkiou Mohamed*
---
## 📋 Table des matières

1. [Présentation du projet](#1-présentation-du-projet)
2. [Architecture du système](#2-architecture-du-système)
3. [Structure du répertoire](#3-structure-du-répertoire)
4. [Description des composants](#4-description-des-composants)
   - [4.1 Study_UI — Interface utilisateur](#41-study_ui--interface-utilisateur)
   - [4.2 Content_Manager — Gestion des questions](#42-content_manager--gestion-des-questions)
   - [4.3 Feedback_Generator — Évaluation et feedback](#43-feedback_generator--évaluation-et-feedback)
   - [4.4 Learner_Model — Modèle d'apprentissage](#44-learner_model--modèle-dapprentissage)
   - [4.5 Cognitive_State_Estimator — Estimation de l'état cognitif](#45-cognitive_state_estimator--estimation-de-létat-cognitif)
   - [4.6 Adaptation_Engine — Adaptation de la session](#46-adaptation_engine--adaptation-de-la-session)
   - [4.7 Interaction_Logger — Journalisation](#47-interaction_logger--journalisation)
5. [Format des données](#5-format-des-données)
6. [Déroulement d'une session](#6-déroulement-dune-session)
7. [Installation et exécution](#7-installation-et-exécution)
8. [Vérification et Validation (V&V)](#8-vérification-et-validation-vv)
9. [Démonstration](#9-démonstration)

---

## 1. Présentation du projet

Le **Smart Study Assistant** est un système pédagogique interactif pensé pour aider un utilisateur à réviser via des QCM adaptatifs. Il ne s'agit pas d'un simple quiz statique : le système **observe le comportement** de l'utilisateur (temps de réponse, niveau de confiance, erreurs répétées) et **adapte en temps réel** la difficulté, le contenu et le mode de révision.

**Ce que fait le système :**

| Fonctionnalité | Description |
|---|---|
| Affichage de questions | QCM avec choix multiples, indice optionnel |
| Collecte de données | Réponse, temps, confiance, utilisation d'indices |
| Feedback immédiat | Correct/incorrect + explication pédagogique |
| Adaptation | Difficulté, mode QUIZ/REVIEW, recommandations |
| Estimation cognitive | Détection de fatigue et de stress |
| Journalisation | Traçabilité complète des échanges inter-agents |

**Technologies utilisées :** Node.js · Ingescape · HTML/CSS/JS (interface Web)

---

## 2. Architecture du système

Le système est organisé en **7 agents autonomes** qui communiquent entre eux via la plateforme **Ingescape**. Chaque agent a une responsabilité claire et bien délimitée.

```
┌─────────────────────────────────────────────────────────────────┐
│                        UTILISATEUR                              │
│              (navigateur Web — localhost:3000)                   │
└────────────────────────┬────────────────────────────────────────┘
                         │  interactions UI
                         ▼
┌─────────────────────────────────┐
│          Study_UI               │ ← Seul agent en contact direct
│  (interface Web + émission      │   avec l'utilisateur
│   des événements utilisateur)   │
└───┬──────────┬──────────┬───────┘
    │          │          │
    ▼          ▼          ▼
┌──────────┐ ┌─────────┐ ┌───────────────────┐
│ Content_ │ │Feedback_│ │Interaction_Logger │
│ Manager  │ │Generator│ │  (journalisation) │
└────┬─────┘ └────┬────┘ └───────────────────┘
     │            │
     ▼            ▼
┌──────────┐ ┌──────────┐
│ Learner_ │ │Cognitive_│
│  Model   │ │  State   │
└────┬─────┘ │Estimator │
     │       └──────────┘
     ▼
┌──────────────┐
│  Adaptation_ │
│   Engine     │
└──────────────┘
```

> **Principe clé :** aucun agent ne gère la logique d'un autre. La communication passe uniquement par des messages Ingescape (publish/subscribe).

---

## 3. Structure du répertoire

```
SMART-STUDY-ASSISTANT/
│
├── agents/                          # Ensemble des agents Ingescape
│   ├── Adaptation_Engine/           # Adaptation de la session
│   ├── Cognitive_State_Estimator/   # Estimation fatigue / stress
│   ├── Content_Manager/             # Sélection et publication des questions
│   ├── Feedback_Generator/          # Évaluation de la réponse + feedback
│   ├── Interaction_Logger/          # Journalisation inter-agents
│   ├── Learner_Model/               # État de progression de l'utilisateur
│   └── Study_UI/                    # Interface Web utilisateur
│
├── data/
│   └── questions.json               # Base de questions (fichier central)
│
├── package.json                     # Dépendances Node.js
├── run_agents_sequential.sh         # Script de lancement sécurisé
└── README.md                        # Ce fichier
```

---

## 4. Description des composants

### 4.1 `Study_UI` — Interface utilisateur

C'est le **seul point de contact** entre l'utilisateur et le reste du système.

**Ce que l'utilisateur voit :**
- Une interface Web accessible à `http://localhost:3000`
- Les boutons : **START** / **NEXT** / **SUBMIT** / **HINT** / **SKIP**
- Un **timer** qui mesure le temps de réponse
- Un **slider de confiance** (de 0 à 10)
- Le feedback après chaque réponse
- Sa progression au fil de la session

**Ce que Study_UI envoie au système :**

| Signal publié | Signification |
|---|---|
| `ui_event` | Type d'action (START, SUBMIT, HINT, SKIP, NEXT) |
| `answer` | Indice de la réponse choisie par l'utilisateur |
| `question_id` | Identifiant de la question en cours |
| `response_time_ms` | Temps mis pour répondre (en millisecondes) |
| `confidence_after` | Niveau de confiance déclaré (0–10) |
| `hint_used` | Booléen : l'indice a-t-il été utilisé ? |
| `skip_used` | Booléen : la question a-t-elle été skippée ? |
| `next_request` | Booléen : demande de passage à la question suivante |

**Ce que Study_UI reçoit du système :**

| Signal reçu | Signification |
|---|---|
| `question_payload` | La question à afficher (texte, choix, métadonnées) |
| `hint_text` | L'indice associé à la question |
| `feedback_message` | Le message "correct" ou "incorrect" |
| `explainability` | L'explication pédagogique |
| `review_card` | Une carte de révision si nécessaire |
| `recommendation` | Une recommandation issue de l'adaptation |

---

### 4.2 `Content_Manager` — Gestion des questions

**Rôle :** sélectionner la bonne question et la publier.

**Comment il choisit :**
1. Il charge le fichier `questions.json`
2. Il filtre selon la **difficulté cible** fournie par `Adaptation_Engine`
3. Il priorise les **thèmes faibles** identifiés par `Learner_Model`
4. Il respecte le **mode courant** (QUIZ ou REVIEW)
5. Il **évite de répéter** immédiatement une question déjà posée

**Comportement spécial :** si l'utilisateur clique HINT, `Content_Manager` publie le champ `hint_text` de la question en cours.

| Sortie | Description |
|---|---|
| `question_payload` | Objet complet de la question (id, texte, choix, difficulté…) |
| `hint_text` | L'indice associé à la question |

---

### 4.3 `Feedback_Generator` — Évaluation et feedback

**Rôle :** déterminer si la réponse est correcte et produire un feedback pédagogique.

**Fonctionnement :**
1. Il reçoit `answer` (choix de l'utilisateur) et compare à `answerIndex` dans `questions.json`
2. Il détermine `is_correct` (booléen)
3. Il génère un message lisible, une explication et, si nécessaire, une carte de révision

| Sortie | Description |
|---|---|
| `is_correct` | `true` ou `false` |
| `feedback_message` | Ex : "Correct ! Bien joué." ou "Incorrect." |
| `explainability` | Explication détaillée du bon réponse |
| `review_card` | Carte récapitulant le point à retenir (en cas d'erreur) |

---

### 4.4 `Learner_Model` — Modèle d'apprentissage

**Rôle :** maintenir un **profil de progression** de l'utilisateur au cours de la session.

**Ce qu'il suit :**

| Donnée | Description |
|---|---|
| Maîtrise par thème | Score de réussite par topic (ex : `Architecture_Design : 60%`) |
| Thèmes faibles | Liste des topics où l'utilisateur a du mal |
| File de révision | Questions à reprendre parce qu'elles ont été mal répondues |

Ces données sont lues par `Content_Manager` (pour choisir la question) et par `Adaptation_Engine` (pour décider comment adapter).

---

### 4.5 `Cognitive_State_Estimator` — Estimation de l'état cognitif

**Rôle :** détecter si l'utilisateur commence à se fatiguer ou à être stressé.

**Il observe :**
- Le temps de réponse (long → possible fatigue)
- Les succès / échecs consécutifs (beaucoup d'échecs → stress possible)
- Les répétitions de comportement identique

| Sortie | Description |
|---|---|
| `fatigue_level` | Niveau de fatigue estimé (échelle numérique) |
| `stress_level` | Niveau de stress estimé |
| `estimator_explain` | Explication courte du raisonnement |

---

### 4.6 `Adaptation_Engine` — Adaptation de la session

**Rôle :** décider comment évoluer la session en fonction de l'état de l'utilisateur.

**Il prend ses décisions en fonction de :**
- Le profil de `Learner_Model` (thèmes faibles, maîtrise)
- Les estimations de `Cognitive_State_Estimator` (fatigue, stress)

**Décisions possibles :**

| Décision | Exemple |
|---|---|
| Changer de mode | Passer de QUIZ à REVIEW si beaucoup d'erreurs |
| Ajuster la difficulté | Diminuer si fatigue détectée, augmenter si bonne maîtrise |
| Recommandation | "Vous semblez fatigué, prenez une pause." |

| Sortie | Description |
|---|---|
| `recommendation` | Message lisible pour l'utilisateur |
| `target_mode` | `QUIZ` ou `REVIEW` |
| `target_difficulty` | Niveau de difficulté cible (1–5) |
| `adaptation_reason` | Explication de la décision prise |

---

### 4.7 `Interaction_Logger` — Journalisation

**Rôle :** tracer **tous** les messages échangés entre les agents.

**Pourquoi :**
- Permet de **déboguer** le système (vérifier qu'un message bien reçu)
- Permet de **valider** le bon fonctionnement (V&V)
- Produit une trace complète de chaque session

---

## 5. Format des données

Le fichier `data/questions.json` est le **coeur de données** du système. Il est lu par `Content_Manager` et `Feedback_Generator`.

**Structure d'une question :**

```json
{
  "id": "arch_05",
  "topic": "Architecture_Design",
  "difficulty": 4,
  "question": "À quoi sert le pattern Adapter ?",
  "choices": [
    "Permettre à deux interfaces incompatibles de trabajar ensemble",
    "Convertir une interface en une autre pour la compatibilité",
    "Définir une famille d'algorithmes interchangeables",
    "Fournir une interface simplifiée à un sous-système complexe"
  ],
  "answerIndex": 1,
  "hint": "Pensez à une prise électrique avec un adaptateur de voyage.",
  "explanation": "Le pattern Adapter permet de convertir l'interface d'une classe en une autre interface attendue par un client, rendant ainsi deux interfaces incompatibles compatibles entre elles."
}
```

| Champ | Type | Description |
|---|---|---|
| `id` | string | Identifiant unique de la question |
| `topic` | string | Thème de la question |
| `difficulty` | integer (1–5) | Niveau de difficulté |
| `question` | string | Énoncé de la question |
| `choices` | array of strings | Les 4 réponses proposées |
| `answerIndex` | integer (0–3) | Indice de la bonne réponse dans `choices` |
| `hint` | string | Indice optionnel pour aider l'utilisateur |
| `explanation` | string | Explication pédagogique de la bonne réponse |

---

## 6. Déroulement d'une session

Voici le flux complet, étape par étape, depuis le clic de l'utilisateur jusqu'à la question suivante :

```
  UTILISATEUR          Study_UI         Content_Manager    Feedback_Generator
      │                   │                   │                    │
      │  ── START ──►     │                   │                    │
      │                   │ ── next_request ─►│                    │
      │                   │                   │ charge questions   │
      │                   │                   │ sélectionne selon  │
      │                   │                   │ difficulté + thème │
      │                   │ ◄── question_payload ──                │
      │  ◄── affiche Q ── │                   │                    │
      │                   │                   │                    │
      │  ── SUBMIT ──►    │                   │                    │
      │                   │ ── answer ────────┼───────────────────►│
      │                   │                   │   compare answer   │
      │                   │                   │   à answerIndex    │
      │                   │ ◄── feedback_message + explainability ─│
      │  ◄── feedback ─── │                   │                    │
      │                   │                   │                    │
      │                   │     [Learner_Model met à jour]         │
      │                   │     [Cognitive_State_Estimator observe] │
      │                   │     [Adaptation_Engine décide]         │
      │                   │                   │                    │
      │  ── NEXT ──►      │ ── next_request ─►│                    │
      │                   │   (nouvelle question selon adaptation) │
```

**Résumé en 8 étapes :**

1. L'utilisateur clique **START**
2. `Study_UI` envoie `next_request = true`
3. `Content_Manager` sélectionne et publie `question_payload`
4. L'utilisateur répond puis clique **SUBMIT**
5. `Feedback_Generator` évalue la réponse et publie le feedback
6. `Learner_Model` met à jour le profil de l'utilisateur
7. `Adaptation_Engine` décide comment adapter la suite
8. La prochaine question est proposée selon les décisions d'adaptation

---

## 7. Installation et exécution

### Prérequis

| Élément | Description |
|---|---|
| Node.js | Runtime nécessaire pour tous les agents |
| Ingescape | Middleware de communication inter-agents |
| Réseau local | Les agents communiquent sur le réseau local |
### Clone du dépôt
**Clone HTTPS** :

```bash
git clone https://github.com/Ayaaayaaa/smart-study-assistant.git
cd smart-study-assistant

```

### Installation

```bash
npm install
```

### Lancement du système

```bash
bash run_agents_sequential.sh
```

> ⚠️ **Important :** le script lance les agents dans un **ordre sécurisé** pour éviter les problèmes de synchronisation. Ne pas lancer les agents manuellement dans un ordre arbitraire.

### Accès à l'interface Web

Une fois `Study_UI` lancé avec l'option `--web`, l'interface est accessible à :

```
http://localhost:3000
```

---

## 8. Vérification et Validation (V&V)

### Vérification (tests techniques)

Les tests suivants ont été réalisés pour s'assurer du bon fonctionnement du système :

| Scénario testé | Description |
|---|---|
| START / NEXT | Vérification que la première question s'affiche correctement et que NEXT déclenche bien la suivante |
| SUBMIT correct | La réponse correcte génère bien un feedback positif et une explication |
| SUBMIT incorrect | La réponse incorrecte génère un feedback négatif, une explication et une carte de révision |
| HINT | Cliquer HINT affiche bien l'indice sans affecter la question en cours |
| SKIP | La question est skippée et une nouvelle est chargée |
| Synchronisation | Vérification que le feedback correspond bien à la question en cours (pas de décalage) |
| Communication inter-agents | Chaque message publié est bien reçu par l'agent concerné (vérifié via `Interaction_Logger`) |

### Validation (tests utilisateur)

Des tests avec des utilisateurs réels ont été effectués pour valider :

| Critère | Objectif |
|---|---|
| Clarté de l'interface | L'utilisateur comprend instinctivement comment utiliser le système |
| Compréhension du feedback | Le message et l'explication sont clairs et utiles |
| Fluidité du flux | Pas de blocage, pas de temps d'attente excessif entre les étapes |
| Absence de confusion | L'utilisateur ne se retrouve jamais dans une situation ambiguë |

---

## 9. Démonstration

### Rapport


### Vidéo de démonstration

La vidéo montre :
- Le lancement du système
- Une session complète (plusieurs questions)
- Les feedbacks générés
- L'adaptation en cours de session

> 🎬 Lien vidéo : *[(Click Here)](https://drive.google.com/file/d/1TxJpeQt3en6Vk0eddh98_PTuH3544X9U/view?usp=sharing)*

---

## Contributeurs

> *Moukil Aya* - *Mbarkiou Mohamed*

---

*Projet réalisé pour le cours HCI / HSI à l'ENSEEIHT (N7).*
