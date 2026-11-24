#!/usr/bin/env python3
"""Validate the AuditSwarm agent team (no API key needed).

Checks agents in .claude/agents/, skills in .claude/skills/, knowledge folders, the
framework file, tool restrictions, and (if present) the eval answer key, against the
Claude Code subagent/skill formats and this project's rules. Exit code 1 on any error.

Usage: python3 scripts/validate_team.py   (also run by `npm run check`)
"""
import json
import os
import re
import sys

try:
    import yaml  # optional; the fallback parser handles this project's simple frontmatter
except ImportError:
    yaml = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AGENTS_DIR = os.path.join(ROOT, ".claude", "agents")
SKILLS_DIR = os.path.join(ROOT, ".claude", "skills")
KNOWLEDGE_DIR = os.path.join(ROOT, "knowledge")
FRAMEWORK = os.path.join(ROOT, "framework", "cis-ig1-scope.json")
ANSWER_KEY = os.path.join(ROOT, "eval", "answer-key.json")
SETTINGS = os.path.join(ROOT, ".claude", "settings.json")

NAME_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
MODELS = ("opus", "sonnet", "haiku")
STATUSES = {"met", "partial", "missing", "not_evidenced"}
DELEGATE_TOOLS = {"Agent", "Task"}  # "Task" is the older name of the Agent tool
WRITE_TOOLS = {"Write", "Edit", "MultiEdit", "NotebookEdit", "Bash"}

# Expected team: name -> model. Assessors are added from the framework file below.
EXPECTED = {
    "orchestrator": "opus",
    "scoping-lead": "sonnet",
    "evidence-verifier": "opus",
    "consistency-checker": "sonnet",
    "gap-planner": "opus",
    "report-writer": "sonnet",
    "agent-builder": "sonnet",
}
READ_ONLY = {"evidence-verifier"}

errors, warnings = [], []


def err(msg):
    errors.append(msg)


def simple_yaml(text):
    """Tiny parser for flat 'key: value' frontmatter with '  - item' lists."""
    data, key = {}, None
    for line in text.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if re.match(r"^\s+-\s", line) and key:
            if not isinstance(data.get(key), list):
                data[key] = []
            data[key].append(line.split("-", 1)[1].strip())
        elif ":" in line and not line.startswith(" "):
            key, val = line.split(":", 1)
            key, val = key.strip(), val.split(" #", 1)[0].strip()
            if len(val) >= 2 and val[0] == val[-1] == '"':
                val = val[1:-1].replace('\\"', '"')
            data[key] = val if val else []
    return data


def frontmatter(path):
    text = open(path, encoding="utf-8").read()
    rel = os.path.relpath(path, ROOT)
    if not text.startswith("---\n"):
        err(f"{rel}: opening --- must be the first line")
        return None, text
    end = text.find("\n---", 4)
    if end == -1:
        err(f"{rel}: no closing ---")
        return None, text
    raw = text[4:end]
    try:
        data = yaml.safe_load(raw) if yaml else simple_yaml(raw)
    except Exception as e:  # noqa: BLE001
        err(f"{rel}: YAML does not parse: {e}")
        return None, text
    if not isinstance(data, dict):
        err(f"{rel}: frontmatter is not a mapping")
        return None, text
    return data, text[end + 4:]


def as_list(v):
    if v is None or v == []:
        return []
    if isinstance(v, list):
        return [str(x).strip() for x in v]
    return [s.strip() for s in str(v).split(",") if s.strip()]


def mentions_id(body, cid):
    return re.search(r"(?<![\d.])" + re.escape(cid) + r"(?![\d])", body) is not None


# ---- framework ----
framework, domains, controls = {}, [], []
try:
    framework = json.load(open(FRAMEWORK, encoding="utf-8"))
    domains = framework.get("domains", [])
    controls = framework.get("controls", [])
except Exception as e:  # noqa: BLE001
    err(f"framework/cis-ig1-scope.json: cannot read ({e})")

domain_ids = {d.get("id") for d in domains}
control_ids = [c.get("id") for c in controls]
if len(controls) != 32:
    err(f"framework: expected 32 controls, found {len(controls)}")
if len(set(control_ids)) != len(control_ids):
    err("framework: duplicate control IDs")
for c in controls:
    if c.get("domain") not in domain_ids:
        err(f"framework: control {c.get('id')} has unknown domain '{c.get('domain')}'")
if framework and set(framework.get("statuses", [])) != STATUSES:
    err("framework: statuses must be exactly met, partial, missing, not_evidenced")
for d in domains:
    if d.get("agent") != f"{d.get('id')}-assessor":
        err(f"framework: domain {d.get('id')} agent should be '{d.get('id')}-assessor'")
    if not any(c.get("domain") == d.get("id") for c in controls):
        err(f"framework: domain {d.get('id')} has no controls")
ASSESSORS = {d.get("agent"): d.get("id") for d in domains}
for a in ASSESSORS:
    EXPECTED[a] = "sonnet"

# ---- skills ----
skills = {}
if not os.path.isdir(SKILLS_DIR):
    err(".claude/skills/ is missing")
for d in sorted(os.listdir(SKILLS_DIR)) if os.path.isdir(SKILLS_DIR) else []:
    path = os.path.join(SKILLS_DIR, d, "SKILL.md")
    if not os.path.isfile(path):
        err(f"skill {d}: missing SKILL.md")
        continue
    fm, body = frontmatter(path)
    if fm is None:
        continue
    skills[d] = fm
    if not NAME_RE.match(d):
        err(f"skill {d}: directory name must be kebab-case")
    if fm.get("name") != d:
        err(f"skill {d}: name '{fm.get('name')}' must equal the directory name")
    desc = (str(fm.get("description", "")) + " " + str(fm.get("when_to_use", ""))).strip()
    if not fm.get("description"):
        err(f"skill {d}: missing description")
    if len(desc) > 1536:
        err(f"skill {d}: description (+ when_to_use) over 1,536 characters")
    if "<" in desc or ">" in desc:
        warnings.append(f"skill {d}: angle brackets in description")
    if str(fm.get("disable-model-invocation", "")).lower() in ("true", "yes", "on", "1"):
        err(f"skill {d}: disable-model-invocation blocks preloading into agents")
    lines = open(path, encoding="utf-8").read().count("\n")
    if lines > 500:
        err(f"skill {d}: SKILL.md over 500 lines ({lines})")

# ---- agents ----
agents, bodies, available = {}, {}, {}
used = {s: [] for s in skills}
ALL_TOOLS = DELEGATE_TOOLS | WRITE_TOOLS | {"Read", "Grep", "Glob", "WebFetch", "WebSearch"}
for f in sorted(os.listdir(AGENTS_DIR)) if os.path.isdir(AGENTS_DIR) else []:
    if not f.endswith(".md"):
        continue
    path = os.path.join(AGENTS_DIR, f)
    fm, body = frontmatter(path)
    if fm is None:
        continue
    name = str(fm.get("name", ""))
    if not name:
        err(f"agent {f}: missing name")
        continue
    if not NAME_RE.match(name):
        err(f"agent {f}: name '{name}' must be kebab-case")
    if f[:-3] != name:
        err(f"agent {f}: file name must equal name '{name}'")
    if name in agents:
        err(f"agent {f}: duplicate name '{name}'")
    agents[name], bodies[name] = fm, body
    if not fm.get("description"):
        err(f"agent {name}: missing description")
    model = str(fm.get("model", ""))
    if model not in MODELS:
        err(f"agent {name}: model '{model}' must be one of {', '.join(MODELS)}")
    elif name in EXPECTED and model != EXPECTED[name]:
        err(f"agent {name}: model should be '{EXPECTED[name]}', found '{model}'")
    if not fm.get("color"):
        warnings.append(f"agent {name}: no color")
    # personality block (parsed by web/scripts/build-team.mjs)
    if "## Who you are" not in body:
        err(f"agent {name}: missing '## Who you are' section")
    if not re.search(r"Your name is \*\*[A-Z][A-Za-z'-]+\*\*", body):
        err(f"agent {name}: missing 'Your name is **FirstName**'")
    if "- **Voice:**" not in body or "- **Working style:**" not in body:
        err(f"agent {name}: missing '- **Voice:**' or '- **Working style:**' line")
    if not re.search(r"^# \S", body, re.M):
        err(f"agent {name}: missing '# Title' heading")
    # skills
    for s in as_list(fm.get("skills")):
        if s not in skills:
            err(f"agent {name}: skill '{s}' not found in .claude/skills/")
        else:
            used[s].append(name)
    # knowledge folder
    if not os.path.isfile(os.path.join(KNOWLEDGE_DIR, name, "README.md")):
        err(f"agent {name}: missing knowledge/{name}/README.md")
    if f"knowledge/{name}/" not in body:
        err(f"agent {name}: body must tell it to read knowledge/{name}/")
    # tools actually available = allowlist (or everything) minus disallowed
    allow = as_list(fm.get("tools"))
    deny = set(as_list(fm.get("disallowedTools")))
    if deny & DELEGATE_TOOLS:  # Agent and Task are the same tool under two names
        deny |= DELEGATE_TOOLS
    if allow and set(allow) & DELEGATE_TOOLS:
        allow = list(set(allow) | DELEGATE_TOOLS)
    avail = (set(allow) if allow else set(ALL_TOOLS)) - deny
    available[name] = avail

expected_names = set(EXPECTED)
for n in sorted(expected_names - set(agents)):
    err(f"team: expected agent '{n}' is missing")
for n in sorted(set(agents) - expected_names):
    err(f"team: unexpected agent '{n}' (add it to EXPECTED in scripts/validate_team.py)")
if len(agents) != 15:
    err(f"team: expected exactly 15 agents, found {len(agents)}")

# delegation: only the orchestrator
for n, avail in available.items():
    if n == "orchestrator":
        if not (avail & DELEGATE_TOOLS):
            err("orchestrator: must have the Agent tool")
    elif avail & DELEGATE_TOOLS:
        err(f"agent {n}: only the orchestrator may use Agent (add it to disallowedTools or use a tools allowlist)")
for n in READ_ONLY:
    if n in available and available[n] & WRITE_TOOLS:
        err(f"agent {n}: must be read-only, but can use {sorted(available[n] & WRITE_TOOLS)}")
for a in ASSESSORS:
    if a in available and available[a] & WRITE_TOOLS:
        err(f"agent {a}: assessors must be read-only (tools: Read, Grep, Glob)")

# assessors mention every safeguard ID in their domain
for a, dom in ASSESSORS.items():
    if a not in bodies:
        continue
    for c in controls:
        if c.get("domain") == dom and not mentions_id(bodies[a], c["id"]):
            err(f"agent {a}: body does not mention safeguard {c['id']}")

for s, who in used.items():
    if not who:
        err(f"skill {s}: not used by any agent")

# ---- answer-key protection ----
settings_ok = False
try:
    deny = json.load(open(SETTINGS, encoding="utf-8")).get("permissions", {}).get("deny", [])
    settings_ok = any(r.startswith("Read(") and "eval/" in r for r in deny)
except Exception as e:  # noqa: BLE001
    err(f".claude/settings.json: cannot read ({e})")
if not settings_ok:
    err(".claude/settings.json: permissions.deny must include a Read rule for eval/")


STATUS_KEYS = ("status", "expected_status", "expected", "final_status")


def status_of(v):
    if isinstance(v, str):
        return v
    if isinstance(v, dict):
        for k in STATUS_KEYS:
            if isinstance(v.get(k), str):
                return v[k]
    return None


def locate_controls(obj):
    """Find (control_id, status) pairs in an answer key of unknown shape, without printing it.

    Accepts a list of objects with control_id/id, or a dict keyed by control IDs, at any depth.
    Picks the candidate that overlaps the framework IDs the most.
    """
    fw = set(control_ids)
    best, best_score = None, 0

    def visit(o):
        nonlocal best, best_score
        cand = None
        if isinstance(o, list) and o and all(isinstance(i, dict) for i in o):
            ids = [str(i.get("control_id") or i.get("id") or "") for i in o]
            if any(ids):
                cand = [(cid, status_of(i)) for cid, i in zip(ids, o)]
        elif isinstance(o, dict) and o and sum(1 for k in o if str(k) in fw) >= len(o) / 2:
            cand = [(str(k), status_of(v)) for k, v in o.items()]
        if cand:
            score = len(fw & {c for c, _ in cand})
            if score > best_score:
                best, best_score = cand, score
        children = o.values() if isinstance(o, dict) else o if isinstance(o, list) else []
        for c in children:
            if isinstance(c, (dict, list)):
                visit(c)

    visit(obj)
    return best


def find_markers(obj, out):
    """Collect string values of any key containing 'marker' (e.g. the injection marker)."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if "marker" in str(k).lower():
                if isinstance(v, str) and v.strip():
                    out.add(v.strip())
                elif isinstance(v, list):
                    out.update(x.strip() for x in v if isinstance(x, str) and x.strip())
            find_markers(v, out)
    elif isinstance(obj, list):
        for v in obj:
            find_markers(v, out)


key_note = "eval answer key: not present (skipped)"
if os.path.isfile(ANSWER_KEY):
    try:
        key = json.load(open(ANSWER_KEY, encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        key = None
        err(f"eval answer key: does not parse ({e})")
    if key is not None:
        pairs = locate_controls(key)
        if pairs is None:
            err("eval answer key: could not find the controls (expected a list of objects with "
                "control_id/id and status/expected, or a map keyed by control ID)")
            pairs = []
        ids = [p[0] for p in pairs]
        if sorted(map(str, ids)) != sorted(control_ids):
            missing = sorted(set(control_ids) - set(map(str, ids)))
            extra = sorted(set(map(str, ids)) - set(control_ids))
            err(f"eval answer key: control IDs don't match the framework (missing {missing}, extra {extra})")
        for cid, st in pairs:
            if st not in STATUSES:
                err(f"eval answer key: control {cid} has invalid status '{st}'")
        markers = set()
        find_markers(key, markers)
        forbidden = {"answer-key"} | markers
        for base in (os.path.join(ROOT, ".claude"), KNOWLEDGE_DIR):
            for dirpath, _, files in os.walk(base):
                for fn in files:
                    p = os.path.join(dirpath, fn)
                    try:
                        text = open(p, encoding="utf-8", errors="ignore").read()
                    except OSError:
                        continue
                    for s in forbidden:
                        if s in text:
                            label = "'answer-key'" if s == "answer-key" else "the answer key's injection marker"
                            err(f"{os.path.relpath(p, ROOT)}: contains {label}; agents must not see the answer key")
        key_note = f"eval answer key: {len(pairs)} controls checked, {len(markers)} marker(s) screened"

print(f"Agents: {len(agents)}  Skills: {len(skills)}  Framework controls: {len(controls)}  Domains: {len(domains)}")
print(key_note)
for w in warnings:
    print("WARNING:", w)
for e in errors:
    print("ERROR:", e)
print("OK" if not errors else f"{len(errors)} error(s)")
sys.exit(1 if errors else 0)
