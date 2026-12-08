"""PreToolUse hook for the agents: tests/ and the quality gate configs are read-only.

Running tests and gates is allowed; editing them is not, so no agent can loosen a rule
to make its code pass.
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


def main() -> None:
    data = json.load(sys.stdin)
    tool = data.get("tool_name", "")
    inp = data.get("tool_input", {})
    if tool == "Bash":
        hit = blocked_bash(inp.get("command", ""))
    else:
        hit = is_protected(inp.get("file_path", "") or inp.get("notebook_path", ""))
    if hit:
        sys.stderr.write(
            "BLOCKED. You are not allowed to edit tests, .claude/, .github/ or quality gate "
            "config files (" + ", ".join(GATE_CONFIGS) + ").\n"
        )
        sys.exit(2)


if __name__ == "__main__":
    main()
