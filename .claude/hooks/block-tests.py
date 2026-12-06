#!/usr/bin/env python3
"""PreToolUse hook for the junior agent: tests/ is read-only, but running tests is allowed."""
import json
import re
import sys

TESTS_PATH = re.compile(r"""(^|/|\s|["'=])tests(/|$|\s|["'])""")
WRITE_CMDS = re.compile(
    r"\b(rm|mv|cp|tee|touch|truncate|chmod|chown|ln|install|dd|rsync|patch|"
    r"sed\s+(-\w*i|--in-place)|perl\s+-\w*i|git\s+(checkout|restore|reset|clean|stash|apply|rm|mv))\b"
)
REDIRECT = re.compile(r">")


def blocked_bash(cmd: str) -> bool:
    # Check each shell segment on its own so `pytest tests/ && echo ok > out.txt` stays allowed.
    for seg in re.split(r"&&|\|\||;|\n", cmd):
        if not TESTS_PATH.search(seg):
            continue
        # Pipes: `cat tests/a | tee x` is fine, but `x | tee tests/a` is not; treat tee/redirect as writes.
        if WRITE_CMDS.search(seg) or REDIRECT.search(seg.split("|")[-1] if "|" in seg else seg):
            return True
    return False


def main() -> None:
    data = json.load(sys.stdin)
    tool = data.get("tool_name", "")
    inp = data.get("tool_input", {})
    if tool == "Bash":
        hit = blocked_bash(inp.get("command", ""))
    else:
        hit = bool(TESTS_PATH.search(inp.get("file_path", "") or inp.get("notebook_path", "")))
    if hit:
        sys.stderr.write("BLOCKED. You are not allowed to edit files in the tests directory.\n")
        sys.exit(2)


if __name__ == "__main__":
    main()
