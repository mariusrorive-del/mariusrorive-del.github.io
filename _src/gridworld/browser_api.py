"""Gridworld in the browser, on Marius Rorive's site.

The team's engine and its HTTP API (gridworld/web_support.py, a Flask app) run in the visitor's browser through
Pyodide. engine.js hands them the requests that the course's web renderer sends to /api/..., in place of a server.
A page with no server needs three additions, made here without changing the team's code:
- the levels follow one another: a moment after a victory the next level starts by itself (a moment after a defeat,
  the same level again; a move gets there at once), and the Quit key restarts the level, since a closed game could
  not be reopened from the page. The change goes through the team's own route, POST /api/actions, so that the
  renderer receives it as any other new state;
- the sphinx asks riddles from a fixed list and checks the answer itself, because its LLM (Ollama) runs on a computer,
  not in a browser. The riddles follow the team's prompt (a familiar household object, two literal clues), an answer
  is accepted in English or in French, and each wrong answer gets a new hint, as the LLM judge was asked to do;
- the answer is checked at once, inside the request, since the browser gives Python no threads.
"""
import json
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

LEVELS = [
    ("levels/n0.json", "Reach the stairs."),
    ("levels/sphinx.json", "A sphinx guards the exit: walk into it and answer its riddle."),
    ("levels/s4-room.json", "The enemies move after you. The star makes you invincible for a few turns."),
    ("levels/chapter1/n1.json", ""),
    ("levels/chapter2/n1.json", ""),
    ("levels/chapter2/n2.json", ""),
    ("levels/chapter2/n3.json", ""),
    ("levels/chapter2/n4.json", ""),
    ("levels/chapter2/n5.json", "The last sphinx stands on the exit."),
]

RIDDLES = [
    ("You open me when it rains and hold me over your head to stay dry. What am I?",
     ["umbrella", "brolly", "parapluie"],
     ["You carry it on cloudy days.", "It has a handle and a canopy that unfolds.", "You leave it by the door, still dripping."]),
    ("You turn me in a lock to open the front door. What am I?",
     ["key", "house key", "cle", "clef"],
     ["It often hangs on a ring with others.", "It fits into a keyhole.", "People lose it when they need it most."]),
    ("You squeeze paste onto me and use me on your teeth every morning. What am I?",
     ["toothbrush", "tooth brush", "brosse a dents", "brosse a dent"],
     ["It stands in a cup by the bathroom sink.", "It has bristles at one end.", "Dentists say to change it every three months."]),
    ("You fill me with water, and I heat it up for your tea. What am I?",
     ["kettle", "electric kettle", "bouilloire"],
     ["It clicks or whistles when the water is ready.", "It has a spout for pouring.", "It sits on the kitchen counter, plugged in."]),
    ("You rest your head on me in bed, and I am filled with feathers or foam. What am I?",
     ["pillow", "oreiller"],
     ["It wears a case that you wash with the sheets.", "You fluff it up before you sleep.", "Children fight with it at sleepovers."]),
    ("You eat soup with me, and you stir your coffee with me. What am I?",
     ["spoon", "teaspoon", "tablespoon", "cuillere", "cuiller", "petite cuillere"],
     ["It lies next to the knife and the fork.", "It has a small bowl at the end of a handle.", "Babies are fed with it."]),
    ("You look into me to brush your hair, and I show you your own face. What am I?",
     ["mirror", "miroir", "glace"],
     ["It hangs above the bathroom sink.", "It shows everything back to front.", "A queen once asked one who was the fairest."]),
    ("You hold my long handle and sweep the floor with me. What am I?",
     ["broom", "balai"],
     ["It stands in a corner next to the dustpan.", "Witches are said to fly on it.", "Its bristles push the dust into a pile."]),
    ("I keep your milk and your vegetables cold in the kitchen. What am I?",
     ["fridge", "refrigerator", "refrigerateur", "frigo", "frigidaire"],
     ["A small light turns on when you open its door.", "It hums quietly all night.", "Magnets hold notes on its door."]),
    ("You dry yourself with me after a shower or a bath. What am I?",
     ["towel", "bath towel", "serviette", "serviette de bain"],
     ["It hangs on a rail in the bathroom.", "You take a big one to the beach.", "It is soft and made of cotton."]),
    ("I ring every morning to wake you up, and I sit next to your bed. What am I?",
     ["alarm clock", "alarm", "clock", "reveil", "reveil matin"],
     ["You set it the night before.", "You can press snooze for five more minutes.", "It shows the time on the bedside table."]),
    ("You light my wick when the power goes out, and I slowly melt. What am I?",
     ["candle", "bougie", "chandelle"],
     ["It stands on birthday cakes.", "It is made of wax.", "You blow it out."]),
]


def words(text: str) -> str:
    """Lower case, no accents, letters only: 'Une Clé !' -> 'une cle'."""
    text = unicodedata.normalize("NFKD", text.lower())
    return " ".join(re.findall(r"[a-z]+", "".join(c for c in text if not unicodedata.combining(c))))


class BrowserSphinx:
    """Same interface as the team's Sphinx: get_question(), answer(text) -> {"correct", "message"}, history."""

    def __init__(self) -> None:
        self.question, self.answers, self.hints = random.choice(RIDDLES)
        self.history = []

    def get_question(self) -> str:
        return self.question

    def answer(self, player_text: str) -> dict:
        said = words(player_text)
        hedged = re.search(r"\b(or|ou)\b", said) is not None          # "a key or a coin" names two objects
        correct = not hedged and any(re.search(r"\b%ss?\b" % re.escape(name), said) for name in self.answers)
        if correct:
            self.history.clear()
            return {"correct": True, "message": "Correct!"}
        given = {turn["hint"] for turn in self.history}
        hint = next((h for h in self.hints if h not in given), self.hints[len(self.history) % len(self.hints)])
        if hedged:
            hint = "Name one object only. " + hint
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
        return f"Victory! On to level {current + 2}…"
    return f"Victory! All {len(LEVELS)} levels cleared. Back to level 1…"


def ended() -> None:
    global ended_at
    ended_at = time.monotonic()


def start_level(engine: Engine, index: int) -> None:
    """Load a level into the same engine, so that the API keeps its session and the renderer simply sees a new state."""
    global current, ended_at
    current, ended_at = index, None
    path, intro = LEVELS[index]
    engine.__init__(Level.load(path), engine.controller, engine.renderer)
    if engine.level.get_sphinx() is not None:          # as web_support.launch() does for a sphinx level
        engine.sphinx = BrowserSphinx()
    engine.message = f"Level {index + 1} of {len(LEVELS)}." + (" " + intro if intro else "")


def play_action(engine: Engine, action: str):
    if action == "quit" or engine.status == "lost":
        start_level(engine, current)
    elif engine.status == "won":
        start_level(engine, (current + 1) % len(LEVELS))
    else:
        engine_action(engine, action)
        if engine.status == "won":
            engine.message = victory_message()
            ended()
        elif engine.status == "lost":
            engine.message = "Game over! The level starts again…"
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
