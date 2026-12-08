const ALLOWED_DIRECTIVES = [
  /^\s*@ts-expect-error\s+\S/u,
  /^\s*prettier-ignore\s*$/u,
  /^\/\s*<reference\s/u,
];

function isAllowedDirective(comment) {
  return ALLOWED_DIRECTIVES.some((pattern) => pattern.test(comment.value));
}

const noComments = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Proíbe comentários no código. Só diretivas de ferramentas são aceitas.",
    },
    schema: [],
    messages: {
      forbidden:
        "Comentários são proibidos. Deixe o código claro pelos nomes ou registre a decisão fora do código.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isAllowedDirective(comment)) {
            context.report({ loc: comment.loc, messageId: "forbidden" });
          }
        }
      },
    };
  },
};

export const localPlugin = {
  meta: { name: "local" },
  rules: { "no-comments": noComments },
};
