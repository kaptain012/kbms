"""Simulated retrieval-augmented answering: permission filter first, then keyword
retrieval, then an answer composed only from the retrieved article. Production swaps
the retrieval for Azure AI Search (with security filters) and Azure OpenAI."""
import re

from .security import is_approved_for

STOP = set("a an the i me my we do does how what when which who is are be to for of on in with and or should "
           "follow step steps show issue issues approved procedure please can you about tell it this that need help if why troubleshoot fix problem".split())
ACTION = re.compile(r"^(please\s+)?(restart|reboot|lock|unlock|disable|enable|block|unblock|shut ?down|execute|run|delete|modify|change|reset|kill|stop|start)\b", re.I)
MIN_SCORE = 5


def _norm(word: str) -> str:
    w = re.sub(r"[^a-z0-9]", "", word.lower())
    return w[:-1] if len(w) > 3 and w.endswith("s") else w


def tokenize(text: str) -> list[str]:
    return [w for w in map(_norm, text.split()) if len(w) > 1 and w not in STOP]


def _match(a: str, b: str) -> bool:
    return a == b or (min(len(a), len(b)) >= 4 and (a.startswith(b) or b.startswith(a)))


def score(tokens: list[str], article: dict) -> int:
    title, tags, system = tokenize(article["title"]), [_norm(t) for t in article["tags"]], tokenize(article["system"])
    total = 0
    for t in tokens:
        total += 3 * any(_match(t, x) for x in tags) + 3 * any(_match(t, x) for x in title) + 2 * any(_match(t, x) for x in system)
    return total


def answer(question: str, articles: list[dict], role: str) -> dict:
    if ACTION.match(question.strip()):
        return {"kind": "refused", "intro": "I can't carry out actions. This assistant is read-only.", "steps": [], "sources": [], "restricted_hidden": False}
    tokens = tokenize(question)

    def rank(pool: list[dict]) -> list[dict]:
        scored = [(score(tokens, a), a) for a in pool]
        return [a for s, a in sorted(scored, key=lambda x: -x[0]) if s >= MIN_SCORE]

    hits = rank([a for a in articles if is_approved_for(role, a)])
    hidden = bool(rank([a for a in articles if a["status"] == "Published" and not is_approved_for(role, a)]))
    if not hits:
        return {"kind": "no_match", "intro": "I couldn't find an approved knowledge article that answers this. I won't guess at an internal procedure.",
                "steps": [], "sources": [], "restricted_hidden": hidden}
    best = hits[0]
    return {"kind": "answer", "intro": f'Based on the approved article {best["id"]} "{best["title"]}" (v{best["version"]}):',
            "steps": best["procedure"], "escalation": best["escalation"],
            "sources": [{"id": a["id"], "title": a["title"], "version": a["version"]} for a in hits[:3]], "restricted_hidden": hidden}
