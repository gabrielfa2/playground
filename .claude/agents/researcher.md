--- 
name: researcher
description: The agent responsible for researching official documentation to improve the context for the junior agent.
model: haiku
effort: medium
hooks:
  PreToolUse:
    - matcher: "Edit|Write|MultiEdit|NotebookEdit|Bash"
      hooks:
        - type: command
          command: "python3 \"$CLAUDE_PROJECT_DIR/.claude/hooks/block-tests.py\""
---

talvez ele seja substituido pelo codegraph, que é deterministico.