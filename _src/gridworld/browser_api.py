"""Gridworld in the browser, on Marius Rorive's site.

The team's engine and its HTTP API (gridworld/web_support.py, a Flask app) run in the visitor's browser through
Pyodide. engine.js hands them the requests that the course's web renderer sends to /api/..., in place of a server.
A page with no server needs a few additions, made here without changing the team's code:
- the levels follow one another: a moment after a victory the next level starts by itself (a moment after a defeat,
  the same level again; a move gets there at once). The change goes through the team's own route, POST /api/actions,
  so that the renderer receives it as any other new state. The Quit key restarts the level, since a closed game could
  not be reopened from the page; during a dialogue it only closes the dialogue;
- the sphinx asks riddles from a fixed list and checks the answer itself, because its LLM (Ollama) runs on a computer,
  not in a browser. The riddles follow the team's prompt (a familiar household object, two literal clues) and are asked
  in the language of the site (SITE_LANG, set by engine.js). An answer is accepted in English or in French, with a
  plural or a small typo. Each wrong answer gets a new hint, as the LLM judge was asked to do; once the hints are
  used up, the sphinx gives the first letter, then the answer itself, so that no visitor stays stuck;
- the answer is checked at once, inside the request, since the browser gives Python no threads.
"""
import json
import os
import random
import re
import time
import unicodedata

from gridworld import web_support
from gridworld.api_render import play_action as engine_action, read_state
from gridworld.controllers.controller import Controller
from gridworld.controllers.terminal_input import TerminalInput
from gridworld.engine import Engine
from gridworld.models.level import Level
from gridworld.views.bash_render import BashRender

FR = os.environ.get("SITE_LANG") == "fr"


def tr(en: str, fr: str) -> str:
    return fr if FR else en


LEVELS = [
    ("levels/n0.json", "Reach the glowing stairs.", "Atteignez l'escalier lumineux."),
    ("levels/sphinx.json", "A sphinx guards the exit: walk into it and answer its riddle.",
     "Un sphinx garde la sortie : avancez vers lui et répondez à son énigme."),
    ("levels/s4-room.json", "The enemies move after you. The star makes you invincible for a few turns.",
     "Les ennemis bougent après vous. L'étoile vous rend invincible quelques tours."),
    ("levels/chapter1/n1.json", "", ""),
    ("levels/chapter2/n1.json", "", ""),
    ("levels/chapter2/n2.json", "", ""),
    ("levels/chapter2/n3.json", "", ""),
    ("levels/chapter2/n4.json", "", ""),
    ("levels/chapter2/n5.json", "The last sphinx stands on the exit.", "Le dernier sphinx se tient sur la sortie."),
]

# question, three hints and the answer, in English then in French; then every name accepted, in either language
RIDDLES = [
    (("You open me when it rains and hold me over your head to stay dry. What am I?",
      ["You carry it on cloudy days.", "It has a handle and a canopy that unfolds.", "You leave it by the door, still dripping."],
      "umbrella"),
     ("On m'ouvre quand il pleut et on me tient au-dessus de sa tête pour rester au sec. Qui suis-je ?",
      ["On l'emporte quand le ciel est gris.", "Il a un manche et une toile qui se déplie.", "On le laisse près de la porte, encore mouillé."],
      "parapluie"),
     ["umbrella", "brolly", "parapluie", "pepin"]),
    (("You turn me in a lock to open the front door. What am I?",
      ["It often hangs on a ring with others.", "It fits into a keyhole.", "People lose it when they need it most."],
      "key"),
     ("On me tourne dans une serrure pour ouvrir la porte d'entrée. Qui suis-je ?",
      ["On l'accroche souvent à un anneau, avec d'autres.", "Elle entre dans le trou de la serrure.", "On la perd toujours quand on en a besoin."],
      "clé"),
     ["key", "house key", "cle", "clef"]),
    (("You squeeze paste onto me and use me on your teeth every morning. What am I?",
      ["It stands in a cup by the bathroom sink.", "It has bristles at one end.", "Dentists say to change it every three months."],
      "toothbrush"),
     ("On met du dentifrice sur moi et on se sert de moi pour les dents chaque matin. Qui suis-je ?",
      ["Elle attend dans un verre près du lavabo.", "Elle a des poils à un bout.", "Les dentistes conseillent de la changer tous les trois mois."],
      "brosse à dents"),
     ["toothbrush", "tooth brush", "brosse a dents", "brosse a dent", "brosse"]),
    (("You fill me with water, and I heat it up for your tea. What am I?",
      ["It clicks or whistles when the water is ready.", "It has a spout for pouring.", "It sits on the kitchen counter, plugged in."],
      "kettle"),
     ("On me remplit d'eau et je la fais chauffer pour le thé. Qui suis-je ?",
      ["Elle fait clic ou siffle quand l'eau est prête.", "Elle a un bec verseur.", "Elle est branchée sur le plan de travail de la cuisine."],
      "bouilloire"),
     ["kettle", "electric kettle", "bouilloire"]),
    (("You rest your head on me in bed, and I am filled with feathers or foam. What am I?",
      ["It wears a case that you wash with the sheets.", "You fluff it up before you sleep.", "Children fight with it at sleepovers."],
      "pillow"),
     ("On pose sa tête sur moi dans le lit, et je suis rempli de plumes ou de mousse. Qui suis-je ?",
      ["On lui met une taie qu'on lave avec les draps.", "On le tapote avant de dormir.", "Les enfants se battent avec pendant les soirées pyjama."],
      "oreiller"),
     ["pillow", "cushion", "oreiller", "coussin", "polochon"]),
    (("You eat soup with me, and you stir your coffee with me. What am I?",
      ["It lies next to the knife and the fork.", "It has a small bowl at the end of a handle.", "Babies are fed with it."],
      "spoon"),
     ("On mange la soupe avec moi et on remue son café avec moi. Qui suis-je ?",
      ["Elle est posée à côté du couteau et de la fourchette.", "Elle a un petit creux au bout d'un manche.", "On s'en sert pour nourrir les bébés."],
      "cuillère"),
     ["spoon", "teaspoon", "tablespoon", "cuillere", "cuiller", "petite cuillere"]),
    (("You look into me to brush your hair, and I show you your own face. What am I?",
      ["It hangs above the bathroom sink.", "It shows everything back to front.", "A queen once asked one who was the fairest."],
      "mirror"),
     ("On me regarde pour se coiffer, et je vous montre votre visage. Qui suis-je ?",
      ["Il est accroché au-dessus du lavabo.", "Il inverse la gauche et la droite.", "Une reine lui demandait qui était la plus belle."],
      "miroir"),
     ["mirror", "miroir", "glace"]),
    (("You hold my long handle and sweep the floor with me. What am I?",
      ["It stands in a corner next to the dustpan.", "Witches are said to fly on it.", "Its bristles push the dust into a pile."],
      "broom"),
     ("On tient mon long manche pour nettoyer le sol de la cuisine. Qui suis-je ?",
      ["Il attend dans un coin, à côté de la pelle.", "On dit que les sorcières volent dessus.", "Ses poils poussent la poussière en tas."],
      "balai"),
     ["broom", "balai", "balayette"]),
    (("I keep your milk and your vegetables cold in the kitchen. What am I?",
      ["A small light turns on when you open its door.", "It hums quietly all night.", "Magnets hold notes on its door."],
      "fridge"),
     ("Je garde votre lait et vos légumes au froid, dans la cuisine. Qui suis-je ?",
      ["Une petite lumière s'allume quand on ouvre sa porte.", "Il ronronne doucement toute la nuit.", "Des aimants tiennent des mots sur sa porte."],
      "frigo"),
     ["fridge", "refrigerator", "refrigerateur", "frigo", "frigidaire"]),
    (("You dry yourself with me after a shower or a bath. What am I?",
      ["It hangs on a rail in the bathroom.", "You take a big one to the beach.", "It is soft and made of cotton."],
      "towel"),
     ("On se sèche avec moi après la douche ou le bain. Qui suis-je ?",
      ["Elle pend à une barre dans la salle de bain.", "On en emporte une grande à la plage.", "Elle est douce, en coton."],
      "serviette"),
     ["towel", "bath towel", "serviette", "serviette de bain", "drap de bain"]),
    (("I ring every morning to wake you up, and I sit next to your bed. What am I?",
      ["You set it the night before.", "You can press snooze for five more minutes.", "It shows the time on the bedside table."],
      "alarm clock"),
     ("Je sonne chaque matin pour vous sortir du lit, et j'attends sur la table de nuit. Qui suis-je ?",
      ["On le règle la veille au soir.", "Un bouton permet de dormir cinq minutes de plus.", "Il affiche l'heure à côté du lit."],
      "réveil"),
     ["alarm clock", "alarm", "clock", "reveil", "reveille", "reveil matin", "radio reveil"]),
    (("You light my wick when the power goes out, and I slowly melt. What am I?",
      ["It stands on birthday cakes.", "It is made of wax.", "You blow it out."],
      "candle"),
     ("On allume ma mèche quand le courant est coupé, et je fonds lentement. Qui suis-je ?",
      ["On en met sur les gâteaux d'anniversaire.", "Elle est faite de cire.", "On souffle dessus pour l'éteindre."],
      "bougie"),
     ["candle", "bougie", "chandelle"]),
]


def words(text: str) -> str:
    """Lower case, no accents, letters only: 'Une Clé !' -> 'une cle'."""
    text = unicodedata.normalize("NFKD", text.lower())
    return " ".join(re.findall(r"[a-z]+", "".join(c for c in text if not unicodedata.combining(c))))


def distance(a: str, b: str) -> int:
    """Edits from a to b: a letter added, removed or changed, or two neighbours swapped, each count one."""
    d = [[i + j if i * j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[-1][-1]


def says(said: str, name: str) -> bool:
    """The answer contains the name, give or take a plural, or a typo in a long enough name."""
    tokens, size = said.split(), len(name.split())
    allowed = 0 if len(name) < 6 else 1 if len(name) < 9 else 2
    for i in range(len(tokens) - size + 1):
        chunk = " ".join(tokens[i:i + size])
        if chunk in (name, name + "s", name + "x") or distance(chunk, name) <= allowed:
            return True
    return False


class BrowserSphinx:
    """Same interface as the team's Sphinx: get_question(), answer(text) -> {"correct", "message"}, history."""

    def __init__(self) -> None:
        en, fr, self.accepted = random.choice(RIDDLES)
        self.question, self.hints, self.name = fr if FR else en
        self.history = []

    def get_question(self) -> str:
        return self.question

    def answer(self, player_text: str) -> dict:
        said = words(player_text)
        hedged = re.search(r"\b(or|ou)\b", said) is not None          # "a key or a coin" names two objects
        if not hedged and any(says(said, name) for name in self.accepted):
            self.history.clear()
            return {"correct": True, "message": tr("Correct!", "Bravo !")}
        tries = len(self.history)
        if tries < len(self.hints):
            hint = self.hints[tries]
        elif tries == len(self.hints):
            letters, parts = len(self.name.replace(" ", "")), len(self.name.split())
            hint = tr(f"The answer starts with “{self.name[0].upper()}” and has {letters} letters"
                      + (f" in {parts} words." if parts > 1 else "."),
                      f"La réponse commence par « {self.name[0].upper()} » et compte {letters} lettres"
                      + (f" en {parts} mots." if parts > 1 else "."))
        else:
            hint = tr(f"The answer is “{self.name}”. Say it to pass.", f"La réponse est « {self.name} ». Dites-la pour passer.")
        if hedged:
            hint = tr("Name one object only. ", "Un seul objet, s'il vous plaît. ") + hint
        self.history.append({"answer": player_text, "hint": hint})
        return {"correct": False, "message": hint}


class InlineThread:
    """The browser gives Python no threads: the answer is checked at once, inside the request."""

    def __init__(self, target, args=(), daemon=None) -> None:
        self.target, self.args = target, args

    def start(self) -> None:
        self.target(*self.args)


web_support.Thread = InlineThread
current = 0
ended_at = None          # when the current level was won or lost
PAUSE = {"won": 1.4, "lost": 1.8}   # seconds to see the victory or the defeat before the game moves on


def victory_message() -> str:
    if current + 1 < len(LEVELS):
        return tr(f"Victory! On to level {current + 2}…", f"Victoire ! Place au niveau {current + 2}…")
    return tr(f"Victory! All {len(LEVELS)} levels cleared. Back to level 1…",
              f"Victoire ! Les {len(LEVELS)} niveaux sont terminés. Retour au niveau 1…")


def ended() -> None:
    global ended_at
    ended_at = time.monotonic()


def start_level(engine: Engine, index: int) -> None:
    """Load a level into the same engine, so that the API keeps its session and the renderer simply sees a new state."""
    global current, ended_at
    current, ended_at = index, None
    path, intro_en, intro_fr = LEVELS[index]
    engine.__init__(Level.load(path), engine.controller, engine.renderer)
    if engine.level.get_sphinx() is not None:          # as web_support.launch() does for a sphinx level
        engine.sphinx = BrowserSphinx()
    intro = tr(intro_en, intro_fr)
    engine.message = tr(f"Level {index + 1} of {len(LEVELS)}.", f"Niveau {index + 1} sur {len(LEVELS)}.") + (" " + intro if intro else "")


def play_action(engine: Engine, action: str):
    if action == "quit":
        if engine.interaction is None:      # during a dialogue, Quit only closes it (the route clears the interaction)
            start_level(engine, current)
    elif engine.status == "lost":
        start_level(engine, current)
    elif engine.status == "won":
        start_level(engine, (current + 1) % len(LEVELS))
    else:
        engine_action(engine, action)
        if engine.status == "won":
            engine.message = victory_message()
            ended()
        elif engine.status == "lost":
            engine.message = tr("Game over! The level starts again…", "Perdu ! Le niveau recommence…")
            ended()
    return read_state(engine)


_apply_verdict = Engine.apply_sphinx_verdict


def apply_sphinx_verdict(self, verdict: dict) -> None:
    _apply_verdict(self, verdict)
    if self.status == "won":
        self.message = victory_message()
        ended()


Engine.apply_sphinx_verdict = apply_sphinx_verdict

engine = Engine(Level.load(LEVELS[0][0]), Controller(TerminalInput()), BashRender())   # as web_support.launch()
start_level(engine, 0)
client = web_support.build_app(engine, read_state, play_action).test_client()


def handle(method: str, path: str, body: str, content_type: str) -> str:
    """One HTTP request from the renderer, answered by the team's Flask app: returns [status, JSON text]."""
    if ended_at is not None and engine.status in PAUSE and time.monotonic() - ended_at >= PAUSE[engine.status]:
        # the renderer polls the state several times a second: the first poll after the pause moves the game on
        client.post("/api/actions", json={"action": "wait"})
    if method == "POST":
        response = client.post(path, data=body, content_type=content_type or None)
    else:
        response = client.get(path)
    return json.dumps([response.status_code, response.get_data(as_text=True)])
