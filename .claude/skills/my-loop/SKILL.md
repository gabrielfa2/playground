---
name: my-loop
description: "A loop that uses to write code, review it, and correct it."
disable-model-invocation: true
---

Use this skill to run loops in tickets to implement them in sequence. The loop is:

1. Research Agent search for context in documentations outside the codebase. If he got 403, he stop and tell the user.
2. Junior Agent implements the code.
3. Reviewer Agent does the /quality-review in junior's code and provides feedback to him.
4. Junior Agent fixes the code based on the feedback.
5. The same Reviewer Agent checks if each feedback was fixed. If anything stills missing, it goes back to the junior agent until he fixes every reviewer feedback.
6. The Senior Agent verifies on the local environment running the code and searching for any issues. If he finds any, he provides feedback to the junior agent and the loop goes back to step 4.
