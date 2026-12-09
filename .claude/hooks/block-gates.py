"""PreToolUse hook for the agents: tests/ and the quality gate configs are read-only.

Running tests and gates is allowed; editing them is not, so no agent can loosen a rule
to make its code pass. Agents also cannot touch git history, talk to GitHub (so they
cannot add approval labels, merge or change branch protection) or run inline interpreter
code that would sidestep the path checks.

This is the first barrier only. The real guarantee is the CI check against main.
"""
import json
import re
import sys

GATE_CONFIGS = [
    "package.json",
    "tsconfig.json",
    ".oxlintrc.json",
    "eslint.config.js",
    ".prettierrc.json",
    ".prettierignore",
    "knip.json",
    ".dependency-cruiser.js",
    "vitest.config.ts",
    "vitest.evals.config.ts",
    ".jscpd.json",
    "stryker.config.json",
    "commitlint.config.js",
    "_typos.toml",
    ".typos.toml",
    "typos.toml",
    "wrangler.jsonc",
    "worker-configuration.d.ts",
    "package-lock.json",
    "vitest.config.mts",
    ".semgrepignore",
    ".gitleaksignore",
    ".gitleaks.toml",
    ".npmrc",
    ".editorconfig",
]

BOUNDARY_START = r"""(^|/|\s|["'=])"""
BOUNDARY_END = r"""($|\s|["'])"""
TESTS_PATH = re.compile(BOUNDARY_START + r"tests(/|" + BOUNDARY_END[1:])
PROTECTED_DIRS = re.compile(BOUNDARY_START + r"\.(claude|github)/")
CONFIG_PATH = re.compile(
    BOUNDARY_START + "(" + "|".join(re.escape(name) for name in GATE_CONFIGS) + ")" + BOUNDARY_END
)
WRITE_CMDS = re.compile(
    r"\b(rm|mv|cp|tee|touch|truncate|chmod|chown|ln|install|dd|rsync|patch|"
    r"sed\s+(-\w*i|--in-place)|perl\s+-\w*i|git\s+(checkout|restore|reset|clean|stash|apply|rm|mv))\b"
)
REDIRECT = re.compile(r">")
HARMLESS_REDIRECT = re.compile(r"&?\d*>>?\s*/dev/null|\d*>&\d+")

GIT_OPTS = r"\bgit\b(?:\s+-[Cc]\s+\S+|\s+--?[\w-]+(?:=\S+)?)*\s+"
GIT_HISTORY = re.compile(
    GIT_OPTS + r"(push|pull|fetch|merge|rebase|revert|cherry-pick|am|apply|reset|"
    r"filter-branch|filter-repo|update-ref|symbolic-ref|replace|notes|worktree)\b"
)
GIT_AMEND = re.compile(GIT_OPTS + r"commit\b[^;&|\n]*--(amend|fixup|squash)")
GITHUB_ACCESS = re.compile(
    r"(^|[\s;&|(`'\"])gh(\s|$)|GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN|api\.github\.com|"
    r"uploads\.github\.com|hosts\.yml|git-credential|\.git-credentials"
)
CMD_START = r"(^|[;&|(`]|\$\()\s*(sudo\s+|exec\s+|env\s+(\S+=\S*\s+)*|\S+=\S*\s+)*(\S*/)?"
INTERPRETERS = r"(python[\d.]*|node|nodejs|perl|ruby|php|deno|bun|tsx|ts-node)"
INLINE_CODE = re.compile(
    CMD_START + INTERPRETERS + r"(\b[^;&|\n]*\s(-c|-e|-p|-pe|-ne|-E|--eval|--print|eval)(\s|$)"
    r"|\s*(-\s*)?(<|$|;|&|\|))",
    re.MULTILINE,
)

PKG_MUTATE = re.compile(
    r"\bnpm\b(?:\s+--?[\w-]+(?:=\S+)?)*\s+(install|i|in|ins|inst|insta|instal|isnt|isnta|isntal|"
    r"add|uninstall|un|unlink|remove|rm|r|update|up|upgrade|udpate|pkg|link|ln|dedupe|ddp|"
    r"audit\s+fix|init|create|set-script|version)\b"
    r"|\b(yarn|pnpm|bun)\b\s+(add|remove|install|i|up|upgrade|update|link|dedupe|pkg)\b"
)

BASH_RULES = [
    (PKG_MUTATE, "package manager commands that change package.json or package-lock.json "
     "(npm install/uninstall/update/pkg...). Use npm ci; ask the dev to add dependencies"),
    (GIT_HISTORY, "git commands that rewrite history, sync with a remote or apply patches"),
    (GIT_AMEND, "git commit --amend/--fixup/--squash"),
    (GITHUB_ACCESS, "GitHub access (gh, tokens, GitHub API): only the dev pushes and opens PRs"),
    (INLINE_CODE, "inline interpreter code (python -c, node -e, heredoc/pipe into an interpreter)"),
]


def is_protected(text: str) -> bool:
    return bool(
        TESTS_PATH.search(text) or CONFIG_PATH.search(text) or PROTECTED_DIRS.search(text)
    )


def blocked_bash(cmd: str) -> bool:
    for seg in re.split(r"&&|\|\||;|\n", cmd):
        if not is_protected(seg):
            continue
        target = HARMLESS_REDIRECT.sub("", seg.split("|")[-1] if "|" in seg else seg)
        if WRITE_CMDS.search(seg) or REDIRECT.search(target):
            return True
    return False


def forbidden_bash_reason(cmd: str) -> str | None:
    for pattern, reason in BASH_RULES:
        if pattern.search(cmd):
            return reason
    return None


def block(message: str) -> None:
    sys.stderr.write("BLOCKED. " + message + "\n")
    sys.exit(2)


def main() -> None:
    data = json.load(sys.stdin)
    tool = data.get("tool_name", "")
    inp = data.get("tool_input", {})
    protected_msg = (
        "You are not allowed to edit tests, .claude/, .github/ or quality gate "
        "config files (" + ", ".join(GATE_CONFIGS) + ")."
    )
    if tool == "Bash":
        cmd = inp.get("command", "")
        reason = forbidden_bash_reason(cmd)
        if reason:
            block("Agents may not use " + reason + ". Ask the dev if you really need it.")
        if blocked_bash(cmd):
            block(protected_msg)
    elif is_protected(inp.get("file_path", "") or inp.get("notebook_path", "")):
        block(protected_msg)


if __name__ == "__main__":
    main()
