/* Home — AI chat with the Tokari orb.
   Hand-written page chunk (not from the Vite build). Uses the React and
   jsx runtime the main bundle exports, like every other page chunk. */
import { Nn as getReact, ut as getJsx, ct as Icon, M as PageHead } from "./index-Be575yuZ.js";

const React = getReact();
const { jsx: h, jsxs: hs } = getJsx();
const { useState, useRef, useEffect, useLayoutEffect } = React;

const SUGGESTIONS = [
  ["activity", "Why did spend jump on Thursday?"],
  ["bot", "Which agent is failing, and why?"],
  ["db", "How can I raise my cache hit rate?"],
  ["wallet", "Will the budget last the month?"],
];

/* Canned answers drawn from the dashboard's own numbers. */
const REPLIES = [
  [/spend|thursday|cost|spike|jump/i,
    "Thursday is at **$214.60** so far, with $77.64 already saved by the prompt cache. The week totals **$2,034**, down 4.3%. Most of today's tokens went through the Gateway (424,675 requests), so that's the first place I'd look if it keeps climbing."],
  [/agent|fail|broken|error/i,
    "**1 agent is failing** right now. An agent is marked failing when more than 10% of its runs end in an error. Open Agents › Fleet to see which model in its chain is breaking the schema; often the fix is to move a fallback model up the chain."],
  [/cache|hit|prefix/i,
    "Today **56% of input** came from the cache (70.2M tokens cached, 36.5M fresh). A prefix is cached when the first 1,024 tokens repeat, so keep things that change, like dates and user names, at the *end* of your system prompts."],
  [/budget|month|forecast|last|wallet|balance|top.?up/i,
    "You've used **$7,863 of $11,000** (76%) on day 26 of 30. At this pace the month ends near **$9,736**, which leaves about $1,264 to spare. The wallet holds $10,087.19, about 35 days at this week's pace, and auto-refill is on."],
  [/model|speed|fast|latency/i,
    "**Atlas mini** is the fastest model right now at 182 tok/s, with a 500 ms median. Across all models the median reply is **0.8 s**, and the cache hit rate today is 62%."],
  [/^(hi|hello|hey|ol[áa]|oi)\b/i,
    "Hi! I'm Tokari. Ask me about spend, agents, models, the cache or your budget, and I'll answer from this workspace's numbers."],
];
const FALLBACK =
  "I'm a demo assistant, so I only know this workspace's dashboard: spend, the wallet, budgets, agents, models and the prompt cache. Try asking about one of those.";

const answerFor = (q) => (REPLIES.find(([re]) => re.test(q)) || [, FALLBACK])[1];

export const calm = () =>
  document.documentElement.dataset.motion === "calm" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/* **bold** and *italic* only; everything else is text. */
export function Rich({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return parts.map((p, i) =>
    p.startsWith("**") ? h("b", { children: p.slice(2, -2) }, i)
      : p.startsWith("*") ? h("em", { children: p.slice(1, -1) }, i)
      : p);
}

/* The robot: a glossy gradient orb with two glowing ^ ^ eyes. */
export function Orb({ size = "lg", state = "idle" }) {
  const ref = useRef(null);
  useEffect(() => {
    if (size !== "lg") return;
    const el = ref.current;
    const move = (e) => {
      if (!el || calm()) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      const mx = Math.max(-1, Math.min(1, dx * 2)), my = Math.max(-1, Math.min(1, dy * 2));
      el.style.setProperty("--look-x", `${mx * 9}px`);
      el.style.setProperty("--look-y", `${my * 6}px`);
      el.style.setProperty("--mx", mx.toFixed(3)); // the body follows too, but less
      el.style.setProperty("--my", my.toFixed(3));
    };
    /* cursor left the window: drift back to the middle */
    const home = (e) => {
      if (e.relatedTarget || !el) return;
      for (const k of ["--look-x", "--look-y", "--mx", "--my"]) el.style.removeProperty(k);
    };
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", home);
    return () => { removeEventListener("pointermove", move); document.removeEventListener("pointerout", home); };
  }, [size]);

  const eye = h("svg", { className: "orb__eye", viewBox: "0 0 20 26", "aria-hidden": "true",
    children: h("path", { d: "M10 2.5c1.5 0 2.4 1.1 3.1 2.8l4.9 13.4c.9 2.6-.6 4.6-3.2 4.6H5.2c-2.6 0-4.1-2-3.2-4.6L6.9 5.3C7.6 3.6 8.5 2.5 10 2.5Z" }) });

  return hs("div", {
    className: `orb orb--${size} is-${state}`, ref, role: size === "lg" ? "img" : undefined,
    "aria-label": size === "lg" ? "Tokari, the assistant" : undefined, "aria-hidden": size === "lg" ? undefined : "true",
    children: [
      hs("div", { className: "orb__body", children: [
        h("span", { className: "orb__swirl" }),
        h("span", { className: "orb__gloss" }),
        hs("span", { className: "orb__eyes", children: [eye, eye] }),
      ] }),
      size === "lg" && h("span", { className: "orb__shadow" }),
    ],
  });
}

function Message({ m }) {
  if (m.who === "me")
    return h("li", { className: "hm-msg is-me", children: h("p", { className: "hm-msg__text", children: m.text }) });
  return hs("li", { className: `hm-msg is-ai${m.typing ? " is-typing" : ""}`, children: [
    h(Orb, { size: "sm", state: m.typing ? "think" : "idle" }),
    m.typing
      ? hs("p", { className: "hm-msg__text hm-dots", "aria-label": "Tokari is typing", children: [h("i", {}), h("i", {}), h("i", {})] })
      : h("p", { className: "hm-msg__text", children: h(Rich, { text: m.text }) }),
  ] });
}

function Composer({ onSend, busy, autoFocus }) {
  const [v, setV] = useState("");
  const ta = useRef(null);
  useLayoutEffect(() => {
    const el = ta.current; if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [v]);
  const send = () => { const t = v.trim(); if (!t || busy) return; onSend(t); setV(""); };
  return hs("form", { className: "hm-compose", onSubmit: (e) => { e.preventDefault(); send(); }, children: [
    h("button", { type: "button", className: "hm-compose__btn", "aria-label": "Attach a file", "data-tip": "Attach", children: h(Icon, { name: "plus" }) }),
    h("textarea", {
      ref: ta, rows: 1, value: v, autoFocus, placeholder: "Ask Tokari about spend, agents, models…",
      "aria-label": "Message Tokari", onChange: (e) => setV(e.target.value),
      onKeyDown: (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } e.stopPropagation(); },
    }),
    h("button", { type: "button", className: "hm-compose__btn", "aria-label": "Speak", "data-tip": "Voice", children: h(Icon, { name: "mic" }) }),
    h("button", { type: "submit", className: "hm-compose__send", "aria-label": "Send", disabled: !v.trim() || busy, children: h(Icon, { name: "send" }) }),
  ] });
}

function greeting() {
  const hr = new Date().getHours();
  return hr < 5 ? "Working late" : hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  /* entrance plays once per visit to the page (load, reload, logo click),
     not again when "New chat" brings the empty state back */
  const [intro, setIntro] = useState(true);
  const timers = useRef([]);
  const end = useRef(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (msgs.length) end.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "end" });
  }, [msgs]);

  const ask = (q) => {
    setIntro(false);
    setBusy(true);
    setMsgs((m) => [...m, { who: "me", text: q }, { who: "ai", typing: true }]);
    const t = setTimeout(() => {
      setMsgs((m) => [...m.slice(0, -1), { who: "ai", text: answerFor(q) }]);
      setBusy(false);
    }, calm() ? 300 : 900 + Math.random() * 700);
    timers.current.push(t);
  };
  const reset = () => { timers.current.forEach(clearTimeout); setMsgs([]); setBusy(false); };

  const empty = msgs.length === 0;
  const rise = (d) => ({ className: "hm-rise", style: { "--d": `${d}s` } });
  const cx = (base, d) => intro ? { className: `${base} hm-rise`, style: { "--d": `${d}s` } } : { className: base };
  return hs("div", { className: `page hm${empty ? " is-empty" : ""}${intro ? " hm-intro" : ""}`, children: [
    !empty && h(PageHead, { title: "Ask Tokari", sub: "Answers from this workspace's usage, spend and agents",
      children: hs("button", { type: "button", className: "btn", onClick: reset, children: [h(Icon, { name: "plus" }), "New chat"] }) }),
    empty
      ? hs("section", { className: "hm-hero", children: [
          h(Orb, { size: "lg", state: busy ? "think" : "idle" }),
          h("h1", { ...cx("hm-hero__title", .45), children: `${greeting()}, Amara` }),
          h("p", { ...cx("hm-hero__sub", .55), children: "I'm Tokari. Ask me anything about your tokens, spend, agents or cache." }),
          h("ul", { className: "hm-sugs", "aria-label": "Suggestions", children: SUGGESTIONS.map(([ic, q], i) =>
            h("li", { ...(intro ? rise(.68 + i * .07) : {}), children: hs("button", { type: "button", className: "hm-sug", onClick: () => ask(q), children: [h(Icon, { name: ic }), h("span", { children: q })] }) }, q)) }),
        ] })
      : hs("ol", { className: "hm-thread", "aria-live": "polite", children: [
          ...msgs.map((m, i) => h(Message, { m }, i)),
          h("li", { ref: end, className: "hm-end", "aria-hidden": "true" }, "end"),
        ] }),
    hs("div", { ...cx("hm-dock", .95), children: [
      h(Composer, { onSend: ask, busy, autoFocus: !empty }),
      h("p", { className: "hm-note", children: "Demo assistant: answers come from the sample dashboard data." }),
    ] }),
  ] });
}
