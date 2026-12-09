const ENTRY = String.raw`^src/index\.ts$`;
const AGENTS = String.raw`^src/agents/(atendente|clinc)\.ts$`;
const TOP = String.raw`^src/(index|agents/(atendente|clinc))\.ts$`;
const ATENDENTE = String.raw`^src/(agents/atendente\.ts$|core/[^/]+/atendente/)`;
const CLINC = String.raw`^src/(agents/clinc\.ts$|core/[^/]+/clinc/)`;

const config = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "nobody-imports-entry",
      comment:
        "src/index.ts monta o Worker e ninguém importa ele, exceto testes.",
      severity: "error",
      from: { pathNot: "^tests/" },
      to: { path: ENTRY },
    },
    {
      name: "agents-only-from-entry",
      comment:
        "atendente.ts e clinc.ts só são importados pelo index.ts (e testes).",
      severity: "error",
      from: { pathNot: String.raw`^(src/index\.ts$|tests/)` },
      to: { path: AGENTS },
    },
    {
      name: "atendente-does-not-use-clinc",
      comment: "O atendente não importa nada do clinc.",
      severity: "error",
      from: { path: ATENDENTE },
      to: { path: CLINC },
    },
    {
      name: "clinc-does-not-use-atendente",
      comment: "O clinc não importa nada do atendente.",
      severity: "error",
      from: { path: CLINC },
      to: { path: ATENDENTE },
    },
    {
      name: "core-does-not-import-top",
      comment: "core não importa index.ts, atendente.ts nem clinc.ts.",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: TOP },
    },
    {
      name: "tools-do-not-use-cache",
      comment: "core/tools não importa cache.",
      severity: "error",
      from: { path: "^src/core/tools/" },
      to: { path: "^src/cache/" },
    },
    {
      name: "cache-is-a-leaf",
      comment: "cache não importa core, index.ts nem os agentes.",
      severity: "error",
      from: { path: "^src/cache/" },
      to: {
        path: String.raw`^src/(core/|(index|agents/(atendente|clinc))\.ts$)`,
      },
    },
    {
      name: "cache-only-from-core",
      comment: "Só core usa cache.",
      severity: "error",
      from: { path: TOP },
      to: { path: "^src/cache/" },
    },
    {
      name: "code-does-not-import-tests",
      severity: "error",
      from: { path: "^src/" },
      to: { path: "^tests/" },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "not-to-dev-dep",
      comment: "Código de produção não importa devDependencies.",
      severity: "error",
      from: { path: "^src/" },
      to: {
        dependencyTypes: ["npm-dev"],
        dependencyTypesNot: ["type-only"],
        pathNot: "node_modules/@cloudflare/workers-types",
      },
    },
    {
      name: "no-non-package-json",
      comment: "Não importa pacote que não está no package.json.",
      severity: "error",
      from: {},
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};

export default config;
