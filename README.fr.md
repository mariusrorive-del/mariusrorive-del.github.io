<a href="https://mariusrorive-del.github.io">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/cover-dark-fr.webp">
    <img alt="La première page du site : Marius Rorive, élève ingénieur en 4ᵉ année de mathématiques appliquées à l'INSA Toulouse" src=".github/readme/cover-fr.webp" width="100%">
  </picture>
</a>

<p align="center">
  <a href="https://mariusrorive-del.github.io"><img alt="Site en ligne" src="https://img.shields.io/badge/Site_en_ligne-mariusrorive--del.github.io-1e40af?style=flat-square"></a>
  <img alt="HTML, CSS, JavaScript" src="https://img.shields.io/badge/HTML_%C2%B7_CSS_%C2%B7_JS-sans_framework-1e293b?style=flat-square">
  <img alt="Pyodide" src="https://img.shields.io/badge/Pyodide-Python_dans_le_navigateur-1e293b?style=flat-square&logo=python&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D-1e293b?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="Français et anglais" src="https://img.shields.io/badge/FR_%C2%B7_EN-bilingue-1e293b?style=flat-square">
  <a href="README.md"><img alt="English version" src="https://img.shields.io/badge/English-version-475569?style=flat-square"></a>
</p>

# mariusrorive-del.github.io

Le portfolio de **Marius Rorive**, élève ingénieur en 4ᵉ année de mathématiques appliquées à l'INSA Toulouse : ses projets, ses compétences et le stage qu'il cherche, en français et en anglais, avec les maths qui tournent en direct dans la page.

## Un aperçu

<table>
  <tr>
    <td width="50%"><a href="https://mariusrorive-del.github.io/accueil.html"><img alt="L'accueil, avec une simulation de Monte-Carlo en direct" src=".github/readme/home-fr.webp"></a></td>
    <td width="50%"><a href="https://mariusrorive-del.github.io/accueil.html#projets"><img alt="Les projets, chacun avec une démo en direct ou un chiffre clé" src=".github/readme/projects-fr.webp"></a></td>
  </tr>
  <tr>
    <td><b>Accueil</b> · un call européen évalué par Monte-Carlo, en direct, face à Black–Scholes</td>
    <td><b>Projets</b> · le recuit simulé et l'arbre binomial, qui tournent dans les cartes</td>
  </tr>
  <tr>
    <td colspan="2"><a href="https://mariusrorive-del.github.io/gridworld/"><img alt="Gridworld dans le navigateur : le diorama 3D et l'énigme du sphinx" src=".github/readme/gridworld-fr.webp"></a></td>
  </tr>
  <tr>
    <td colspan="2"><b>Gridworld</b> · le jeu de l'équipe de l'INSA, jouable en ligne : son moteur Python tourne dans la page, sous le rendu 3D du cours</td>
  </tr>
</table>

## Les pages

| Page | Ce qu'on y trouve |
| :-- | :-- |
| [Première page](https://mariusrorive-del.github.io/) | L'essentiel en une minute, le long d'un fil qui se remplit pendant qu'on descend ; tout en bas, le site s'ouvre tout seul |
| [Accueil](https://mariusrorive-del.github.io/accueil.html) | Parcours, projets, compétences, expérience, formation et au-delà des études |
| [Projets](https://mariusrorive-del.github.io/projets.html) | Chaque projet en détail, avec sa méthode et la vérification de ses résultats |
| [Compétences](https://mariusrorive-del.github.io/competences.html) | Ce que je sais faire, et où je l'ai utilisé |
| [LLM](https://mariusrorive-del.github.io/ia.html) | VerifAI et le travail sur les grands modèles de langage |
| [Stage](https://mariusrorive-del.github.io/stage.html) | Le stage que je cherche, et ce que je peux apporter |
| [Gridworld](https://mariusrorive-del.github.io/gridworld/) | Le jeu, dans le navigateur |

## En direct dans la page

- **Monte-Carlo** · 48 trajectoires du cours d'une action sur un an, et le prix d'un call européen face à Black–Scholes
- **Voyageur de commerce** · recuit simulé sur 20 villes, avec le schéma de refroidissement adaptatif du rapport
- **Arbre binomial** · le prix de Cox–Ross–Rubinstein d'un call qui converge vers Black–Scholes, avec une erreur en O(1/N)
- **Smile de volatilité** · le smile de Heston quand la corrélation va de −0,7 à 0,7
- **Gridworld** · le moteur et l'API Flask de l'équipe tournent dans la page avec Pyodide ; le sphinx pose son énigme en français ou en anglais

## Comment c'est fait

- Du HTML, du CSS et du JavaScript, sans framework. La feuille de style et les scripts sont dans `_src/`, et `python _src/build.py` les recopie dans chaque page, pour qu'une page arrive en une seule requête.
- Chaque page contient les deux langues ; le bouton FR/EN en affiche une et retient le choix.
- `python _src/gridworld/build.py` reconstruit `gridworld/` à partir du dépôt de l'équipe : le rendu du cours, plus `engine.js` et `browser_api.py`, qui font tourner le code Python du jeu dans la page.
- Publié par GitHub Pages. Les dossiers dont le nom commence par `_` ne sont pas publiés sur le site.

```text
index.html          première page
accueil.html        accueil
projets.html  competences.html  ia.html  stage.html  404.html
gridworld/          le jeu dans le navigateur
cv/  img/  *.pdf    CV, logos, rapports et synthèses
_src/               feuille de style, scripts et scripts de construction (non publiés)
```

## Crédits

Gridworld : jeu de l'équipe Gridworld de l'INSA, rendu navigateur fourni par le cours, modèles 3D et sprites de [Kenney](https://kenney.nl) (CC0), [Three.js](https://threejs.org) (MIT), [Pyodide](https://pyodide.org). Polices : Inter, Space Grotesk et JetBrains Mono.

<p align="center"><sub>© 2026 Marius Rorive · <a href="https://www.linkedin.com/in/marius-rorive-71a400212/">LinkedIn</a> · rorive@insa-toulouse.fr</sub></p>
