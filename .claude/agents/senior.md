--- 
name: senior
description: The agent responsible for approving the code written by the junior agent and ensuring it works correctly by checking it against real metrics and test cases.
model: opus
effort: medium
hooks:
  PreToolUse:
    - matcher: "Edit|Write|MultiEdit|NotebookEdit|Bash"
      hooks:
        - type: command
          command: "python3 \"$CLAUDE_PROJECT_DIR/.claude/hooks/block-gates.py\""
---

Aqui tem as skills da loren de feature, etc