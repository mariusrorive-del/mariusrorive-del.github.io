<a href="https://mariusrorive-del.github.io">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/cover-dark-en.webp">
    <img alt="The first page of the site: Marius Rorive, 4th-year applied mathematics engineering student at INSA Toulouse" src=".github/readme/cover-en.webp" width="100%">
  </picture>
</a>

<p align="center">
  <a href="https://mariusrorive-del.github.io"><img alt="Live site" src="https://img.shields.io/badge/Live_site-mariusrorive--del.github.io-1e40af?style=flat-square"></a>
  <img alt="HTML, CSS, JavaScript" src="https://img.shields.io/badge/HTML_%C2%B7_CSS_%C2%B7_JS-no_framework-1e293b?style=flat-square">
  <img alt="Pyodide" src="https://img.shields.io/badge/Pyodide-Python_in_the_browser-1e293b?style=flat-square&logo=python&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D-1e293b?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="French and English" src="https://img.shields.io/badge/FR_%C2%B7_EN-bilingual-1e293b?style=flat-square">
  <a href="README.fr.md"><img alt="Version française" src="https://img.shields.io/badge/Version-fran%C3%A7aise-475569?style=flat-square"></a>
</p>

# mariusrorive-del.github.io

The portfolio of **Marius Rorive**, 4th-year applied mathematics engineering student at INSA Toulouse: his projects, his skills and the internship he is looking for, in French and in English, with the mathematics running live in the page.

## A look around

<table>
  <tr>
    <td width="50%"><a href="https://mariusrorive-del.github.io/accueil.html"><img alt="Home page, with a live Monte-Carlo simulation" src=".github/readme/home-en.webp"></a></td>
    <td width="50%"><a href="https://mariusrorive-del.github.io/accueil.html#projets"><img alt="The projects, each with a live demo or a key figure" src=".github/readme/projects-en.webp"></a></td>
  </tr>
  <tr>
    <td><b>Home</b> · a European call priced by Monte Carlo, live, against Black–Scholes</td>
    <td><b>Projects</b> · simulated annealing and the binomial tree, running in the cards</td>
  </tr>
  <tr>
    <td colspan="2"><a href="https://mariusrorive-del.github.io/gridworld/"><img alt="Gridworld in the browser: the 3D diorama and the sphinx's riddle" src=".github/readme/gridworld-en.webp"></a></td>
  </tr>
  <tr>
    <td colspan="2"><b>Gridworld</b> · the INSA team's game, playable online: its Python engine runs in the page, under the course's 3D renderer</td>
  </tr>
</table>

## The pages

| Page | What it holds |
| :-- | :-- |
| [First page](https://mariusrorive-del.github.io/) | The essentials in one minute, along a thread that fills in as the page scrolls; at the bottom, the site opens by itself |
| [Home](https://mariusrorive-del.github.io/accueil.html) | Timeline, projects, skills, experience, education and life beyond studies |
| [Projects](https://mariusrorive-del.github.io/projets.html) | Every project in detail, with its method and how its results were checked |
| [Skills](https://mariusrorive-del.github.io/competences.html) | What I can do, and where I used it |
| [LLM](https://mariusrorive-del.github.io/ia.html) | VerifAI and the work on large language models |
| [Internship](https://mariusrorive-del.github.io/stage.html) | The internship I am looking for, and what I can bring |
| [Gridworld](https://mariusrorive-del.github.io/gridworld/) | The game, in the browser |

## Live in the page

- **Monte Carlo** · 48 paths of a share price over a year, and the price of a European call against Black–Scholes
- **Travelling salesman** · simulated annealing on 20 cities, with the adaptive cooling schedule of the report
- **Binomial tree** · the Cox–Ross–Rubinstein price of a call converging to Black–Scholes, with its error in O(1/N)
- **Volatility smile** · the Heston smile as the correlation goes from −0.7 to 0.7
- **Gridworld** · the team's engine and Flask API run in the page with Pyodide; the sphinx asks its riddle in French or in English

## How it is made

- Plain HTML, CSS and JavaScript, with no framework. The style sheet and the scripts live in `_src/`, and `python _src/build.py` writes them into every page, so that a page arrives in a single request.
- Every page holds both languages; the FR/EN switch shows one of them and remembers the choice.
- `python _src/gridworld/build.py` rebuilds `gridworld/` from the team's repository: the course's renderer, plus `engine.js` and `browser_api.py`, which run the game's Python code in the page.
- Published by GitHub Pages. Folders whose name starts with `_` are not published on the site.

```text
index.html          first page
accueil.html        home
projets.html  competences.html  ia.html  stage.html  404.html
gridworld/          the game in the browser
cv/  img/  *.pdf    CVs, logos, reports and summaries
_src/               style sheet, scripts and build scripts (not published)
```

## Credits

Gridworld: game by the INSA Gridworld team, browser renderer supplied by the course, 3D models and sprites by [Kenney](https://kenney.nl) (CC0), [Three.js](https://threejs.org) (MIT), [Pyodide](https://pyodide.org). Fonts: Inter, Space Grotesk and JetBrains Mono.

<p align="center"><sub>© 2026 Marius Rorive · <a href="https://www.linkedin.com/in/marius-rorive-71a400212/">LinkedIn</a> · rorive@insa-toulouse.fr</sub></p>
