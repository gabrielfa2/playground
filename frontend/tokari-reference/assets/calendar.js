/* Calendar — week board, mini calendar, upcoming events and an AI helper.
   Hand-written page chunk (not from the Vite build), like home.js. Uses the
   React and jsx runtime the main bundle exports. */
import { Nn as getReact, ut as getJsx, ct as Icon } from "./index-Be575yuZ.js";
import { calm, Rich } from "./home.js";

const React = getReact();
const { jsx: h, jsxs: hs } = getJsx();
const { useState, useRef, useEffect } = React;

/* The board opens on the week of Monday, October 12 2026. */
const BASE = new Date(2026, 9, 12);
const START = 7 * 60 + 30;   // top of the grid, 07:30
const END = 14 * 60 + 30;    // bottom of the grid, 14:30
const HOUR = 100;            // px per hour
const PPM = HOUR / 60;

const photo = (n) => `/tokari/photos/366-tokari/${n}.jpg`;
const PEOPLE = { me: "me", ad: "p-adaeze", le: "p-lena", lu: "p-lucia", sa: "p-sana" };

const toMin = (t) => { const [a, b] = t.split(":").map(Number); return a * 60 + b; };
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hourLabel = (hr) => `${hr % 12 || 12}:00 ${hr < 12 ? "AM" : "PM"}`;
const dateOf = (d) => new Date(BASE.getFullYear(), BASE.getMonth(), BASE.getDate() + d);
const dayName = (d) => dateOf(d).toLocaleDateString("en-US", { weekday: "short" });
const dayNum = (d) => dateOf(d).getDate();
const monthLabel = (d) => dateOf(d).toLocaleDateString("en-US", { month: "long", year: "numeric" });

/* d = days from BASE (0 = Mon 12). */
const SEED = [
  { d: 0, s: "07:40", e: "08:50", t: "Client meeting", c: "sky", p: ["sa", "ad", "lu", "me"], more: 3 },
  { d: 0, s: "11:00", e: "13:00", t: "Accessibility testing", c: "sand", p: ["ad", "me"] },
  { d: 1, s: "08:10", e: "09:30", t: "Preparing project presentation", c: "rose", p: ["me"] },
  { d: 1, s: "09:40", e: "11:05", t: "Design review with art director", c: "lilac", p: ["sa"] },
  { d: 1, s: "12:20", e: "13:20", t: "Research sync", c: "berry", p: ["lu", "ad"] },
  { d: 2, s: "07:40", e: "08:40", t: "Sprint planning", c: "sky", p: ["le", "lu"] },
  { d: 2, s: "11:20", e: "12:20", t: "Design handoff", c: "sky", p: ["me", "ad"], more: 2 },
  { d: 2, s: "12:50", e: "13:50", t: "QA testing", c: "mint", p: ["sa", "ad"] },
  { d: 3, s: "08:50", e: "10:10", t: "Content audit", c: "sand", p: ["lu", "me", "sa", "le"], more: 1 },
  { d: 3, s: "10:40", e: "11:50", t: "Content localization", c: "rose", p: ["lu", "me"] },
  { d: 4, s: "08:20", e: "09:20", t: "Brand assets sync", c: "lilac", p: ["lu", "me"] },
  { d: 4, s: "09:40", e: "10:50", t: "Content review", c: "rose", p: ["sa", "lu"] },
  { d: 4, s: "11:50", e: "14:00", t: "Brand assets review", c: "peach", p: ["ad", "me"] },
  { d: 6, s: "10:00", e: "11:10", t: "Week planning", c: "mint", p: ["me"] },
].map((e, i) => ({ ...e, id: `e${i}`, s: toMin(e.s), e: toMin(e.e) }));

const SLOT = { d: 2, s: toMin("08:50"), e: toMin("09:50") };

const DOT = { sky: "#5aa8e8", sand: "#eab14a", rose: "#ee7f93", lilac: "#a77ee8", berry: "#de6aa8", mint: "#4dcf94", peach: "#f09a62" };

const UPCOMING = [
  { icon: "users", t: "Team meeting", time: "08:00 – 10:00", c: "mint" },
  { icon: "coffee", t: "Workshop", time: "13:00 – 14:00", c: "sand" },
  { icon: "pen", t: "Design review", time: "16:30 – 17:00", c: "lilac" },
];

/* Free gaps of at least `len` minutes between 08:00 and 14:00 on day d. */
function freeGaps(events, d, len = 30) {
  const busy = events.filter((e) => e.d === d).sort((a, b) => a.s - b.s);
  const gaps = [];
  let at = 8 * 60;
  for (const e of busy) {
    if (e.s - at >= len) gaps.push([at, e.s]);
    at = Math.max(at, e.e);
  }
  if (14 * 60 - at >= len) gaps.push([at, 14 * 60]);
  return gaps;
}

function answer(q, events, day) {
  const d = /tomorrow/i.test(q) ? day + 1 : day;
  const label = `${dayName(d)} ${dayNum(d)}`;
  const list = events.filter((e) => e.d === d).sort((a, b) => a.s - b.s);
  if (!list.length) return `**${label}** is clear. It's a good day for deep work, so I'd block the morning before meetings creep in.`;
  const gaps = freeGaps(events, d).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
  const span = `${fmt(list[0].s)} to ${fmt(Math.max(...list.map((e) => e.e)))}`;
  const focus = gaps.length
    ? `Your best focus window is **${fmt(gaps[0][0])} – ${fmt(gaps[0][1])}**.`
    : "There's no gap of 30 minutes or more, so I'd move one meeting to make room for focus time.";
  return `**${label}** has ${list.length} event${list.length > 1 ? "s" : ""}, from ${span}. ${focus}`;
}

function Avatars({ people, more }) {
  return hs("div", { className: "cal-avs", children: [
    ...people.map((p) => h("img", { src: photo(PEOPLE[p]), alt: "", loading: "lazy" }, p)),
    more ? h("span", { className: "cal-avs__more", children: `+${more}` }) : null,
  ] });
}

function Event({ ev, i }) {
  const top = (ev.s - START) * PPM + 2;
  const height = (ev.e - ev.s) * PPM - 4;
  return hs("article", {
    className: `cal-ev cal-ev--${ev.c}${ev.fresh ? " is-new" : ""}`,
    style: { top, height, "--d": `${0.15 + i * 0.035}s` },
    "aria-label": `${ev.t}, ${fmt(ev.s)} to ${fmt(ev.e)}`,
    children: [
      h("h3", { className: "cal-ev__title", children: ev.t }),
      h("p", { className: "cal-ev__time", children: `${fmt(ev.s)} – ${fmt(ev.e)}` }),
      h(Avatars, { people: ev.p, more: ev.more }),
    ],
  });
}

const HOURS = Array.from({ length: Math.floor((END - START) / 60) + 1 }, (_, i) => Math.ceil(START / 60) + i)
  .filter((hr) => hr * 60 > START && hr * 60 < END);

function Board({ week, events, slot, selected, onSelect, onSlot }) {
  const scroller = useRef(null);
  const [atEnd, setAtEnd] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => week * 7 + i);

  useEffect(() => {
    const el = scroller.current; if (!el) return;
    const check = () => setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check); ro.observe(el);
    return () => { el.removeEventListener("scroll", check); ro.disconnect(); };
  }, []);

  /* bring the selected day into view */
  useEffect(() => {
    const el = scroller.current;
    if (selected == null || !el) return;
    const col = el.querySelector(`[data-day="${selected}"]`);
    if (!col) return;
    const l = col.offsetLeft, r = l + col.offsetWidth;
    if (l < el.scrollLeft || r > el.scrollLeft + el.clientWidth - 110)
      el.scrollTo({ left: Math.max(0, l - 8), behavior: calm() ? "auto" : "smooth" });
  }, [selected, week]);

  let n = 0;
  return hs("div", { className: "cal-board", children: [
    h("div", { className: `cal-scroll${atEnd ? " is-end" : ""}`, ref: scroller, children:
      hs("div", { className: "cal-track", children: [
        h("div", { className: "cal-heads", children: days.map((d) => {
          const we = dateOf(d).getDay() % 6 === 0;
          return h("button", {
            type: "button", "data-day": d,
            className: `cal-head${we ? " is-weekend" : ""}${selected === d ? " is-on" : ""}`,
            "aria-pressed": selected === d, onClick: () => onSelect(d),
            children: `${dayName(d)} ${dayNum(d)}`,
          }, d);
        }) }),
        hs("div", { className: "cal-grid", style: { height: (END - START) * PPM }, children: [
          ...HOURS.map((hr) => h("i", { className: "cal-line", style: { top: (hr * 60 - START) * PPM } }, hr)),
          ...days.map((d) => hs("div", { className: "cal-col", children: [
            ...events.filter((e) => e.d === d).sort((a, b) => a.s - b.s).map((ev) => h(Event, { ev, i: n++ }, ev.id)),
            slot && slot.d === d && h("button", {
              type: "button", className: "cal-slot",
              style: { top: (slot.s - START) * PPM + 2, height: (slot.e - slot.s) * PPM - 4 },
              "aria-label": `Add an event on ${dayName(d)} ${dayNum(d)} at ${fmt(slot.s)}`,
              onClick: onSlot, children: h(Icon, { name: "plus" }),
            }),
          ] }, d)),
        ] }),
      ] }),
    }),
    h("div", { className: "cal-hours", "aria-hidden": "true", children: HOURS.map((hr) =>
      h("span", { style: { top: (hr * 60 - START) * PPM }, children: hourLabel(hr) }, hr)) }),
  ] });
}

function MiniCal({ week, events, selected, onWeek, onSelect }) {
  const days = Array.from({ length: 7 }, (_, i) => week * 7 + i);
  return hs("section", { className: "cal-card cal-mini", "aria-label": "Mini calendar", children: [
    hs("header", { className: "cal-card__head", children: [
      h("h2", { children: monthLabel(week * 7 + 3) }),
      hs("div", { className: "cal-arrows", children: [
        h("button", { type: "button", className: "cal-round cal-round--sm", "aria-label": "Previous week", onClick: () => onWeek(-1), children: h(Icon, { name: "chevL" }) }),
        h("button", { type: "button", className: "cal-round cal-round--sm", "aria-label": "Next week", onClick: () => onWeek(1), children: h(Icon, { name: "chevR" }) }),
      ] }),
    ] }),
    h("div", { className: "cal-mini__row", children: days.map((d) => {
      const we = dateOf(d).getDay() % 6 === 0;
      const dots = [...new Set(events.filter((e) => e.d === d).map((e) => e.c))].slice(0, 2);
      return hs("button", {
        type: "button", className: `cal-mini__day${we ? " is-weekend" : ""}${selected === d ? " is-on" : ""}`,
        "aria-pressed": selected === d, "aria-label": dateOf(d).toDateString(), onClick: () => onSelect(d),
        children: [
          h("span", { className: "cal-mini__wd", children: dayName(d) }),
          h("b", { children: dayNum(d) }),
          h("span", { className: "cal-mini__dots", children: dots.map((c) => h("i", { style: { background: DOT[c] } }, c)) }),
        ],
      }, d);
    }) }),
  ] });
}

function Upcoming() {
  return hs("section", { className: "cal-card cal-up", "aria-label": "Upcoming events", children: [
    hs("header", { className: "cal-card__head", children: [
      h("h2", { children: "Upcoming events" }),
      h("a", { className: "cal-link", href: "#", onClick: (e) => e.preventDefault(), children: "View all" }),
    ] }),
    h("ul", { className: "cal-up__list", children: UPCOMING.map((u) => hs("li", { className: `cal-up__item cal-up__item--${u.c}`, children: [
      h("span", { className: "cal-up__icon", children: h(Icon, { name: u.icon }) }),
      hs("div", { children: [h("b", { children: u.t }), h("span", { children: u.time })] }),
    ] }, u.t)) }),
  ] });
}

const BARS = Array.from({ length: 46 }, (_, i) =>
  0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45 + 1)));

function Voice() {
  const LEN = 30;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const started = performance.now() - t * 1000;
    const id = setInterval(() => {
      const nt = (performance.now() - started) / 1000;
      if (nt >= LEN) { setT(0); setPlaying(false); } else setT(nt);
    }, 100);
    return () => clearInterval(id);
  }, [playing]);
  const left = Math.ceil(LEN - t);
  const p = t / LEN;
  return hs("div", { className: "cal-voice", children: [
    h("button", { type: "button", className: "cal-voice__play", "aria-label": playing ? "Pause" : "Play voice note", onClick: () => setPlaying((v) => !v),
      children: h(Icon, { name: playing ? "pause" : "play" }) }),
    h("span", { className: "cal-voice__wave", "aria-hidden": "true", children: BARS.map((b, i) =>
      h("i", { className: i / BARS.length < p ? "is-done" : "", style: { height: `${b * 100}%` } }, i)) }),
    h("span", { className: "cal-voice__time", children: `0:${String(playing || t ? left : LEN).padStart(2, "0")}` }),
  ] });
}

function Assistant({ events, day }) {
  const [msgs, setMsgs] = useState([
    { who: "me", text: "I have a busy day tomorrow." },
    { who: "ai", text: "I can help organize your schedule. Want me to find the best time for your meetings and focus work?" },
    { who: "voice" },
    { who: "ai", text: "Sure. I'll find a better balance between meetings and focus time." },
  ]);
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const body = useRef(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const el = body.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: calm() ? "auto" : "smooth" }); }, [msgs]);

  const send = (e) => {
    e.preventDefault();
    const q = v.trim(); if (!q || busy) return;
    setV(""); setBusy(true);
    setMsgs((m) => [...m, { who: "me", text: q }, { who: "ai", typing: true }]);
    timers.current.push(setTimeout(() => {
      setMsgs((m) => [...m.slice(0, -1), { who: "ai", text: answer(q, events, day) }]);
      setBusy(false);
    }, calm() ? 250 : 800 + Math.random() * 500));
  };

  return hs("section", { className: "cal-card cal-ai", "aria-label": "AI Assistant", children: [
    hs("header", { className: "cal-card__head", children: [
      h("h2", { children: "AI Assistant" }),
      h("button", { type: "button", className: "cal-icon-btn", "aria-label": "Filter", "data-tip": "Filter", children: h(Icon, { name: "filter" }) }),
    ] }),
    h("ol", { className: "cal-ai__thread", ref: body, "aria-live": "polite", children: msgs.map((m, i) =>
      m.who === "voice" ? h("li", { className: "cal-ai__voice", children: h(Voice, {}) }, i)
      : m.who === "me" ? h("li", { className: "cal-ai__me", children: m.text }, i)
      : h("li", { className: `cal-ai__bot${m.typing ? " is-typing" : ""}`, children: m.typing
          ? hs("span", { className: "cal-dots", "aria-label": "Assistant is typing", children: [h("i", {}), h("i", {}), h("i", {})] })
          : h(Rich, { text: m.text }) }, i)) }),
    hs("form", { className: "cal-ai__compose", onSubmit: send, children: [
      h("button", { type: "button", className: "cal-ai__clip", "aria-label": "Attach a file", "data-tip": "Attach",
        children: h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children:
          h("path", { d: "m20 11.5-7.6 7.6a5 5 0 0 1-7.1-7.1l8.3-8.3a3.3 3.3 0 0 1 4.7 4.7l-8.3 8.3a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6" }) }) }),
      h("input", { value: v, placeholder: "Ask anything...", "aria-label": "Ask the assistant",
        onChange: (e) => setV(e.target.value), onKeyDown: (e) => e.stopPropagation() }),
      h("button", { type: v.trim() ? "submit" : "button", className: "cal-ai__mic", "aria-label": v.trim() ? "Send" : "Speak",
        disabled: busy, children: h(Icon, { name: v.trim() ? "send" : "mic" }) }),
    ] }),
  ] });
}

const VIEWS = [["board", "Week board"], ["list", "List"], ["org", "Timeline"]];

export default function Calendar() {
  const [week, setWeek] = useState(0);
  const [events, setEvents] = useState(SEED);
  const [slot, setSlot] = useState(SLOT);
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("board");

  const shiftWeek = (dir) => { setWeek((w) => w + dir); setSelected(null); };
  const select = (d) => setSelected((s) => (s === d ? null : d));
  const weekSlot = slot && Math.floor(slot.d / 7) === week ? slot : null;

  const add = (d, s, e) => {
    const id = `n${Date.now()}`;
    setEvents((list) => [...list.map((x) => ({ ...x, fresh: false })),
      { id, d, s, e, t: "New task", c: "sky", p: ["me"], fresh: true }]);
  };
  const fillSlot = () => { add(slot.d, slot.s, slot.e); setSlot(null); };

  /* Add task: first free hour on the selected day, else the next day that has one */
  const addTask = () => {
    const first = selected ?? week * 7;
    for (let k = 0; k < 7; k++) {
      const d = week * 7 + ((first - week * 7 + k) % 7);
      const gap = freeGaps(slot ? [...events, slot] : events, d, 60)
        .find(([a, b]) => Math.ceil(a / 10) * 10 + 60 <= b);
      if (gap) {
        const s = Math.ceil(gap[0] / 10) * 10;
        add(d, s, s + 60);
        setSelected(d);
        return;
      }
    }
  };

  const assistantDay = selected ?? week * 7 + 3;

  return hs("div", { className: "page cal", children: [
    hs("div", { className: "cal-main", children: [
      hs("div", { className: "cal-top cal-rise", style: { "--d": "0s" }, children: [
        h("h1", { className: "cal-title", children: monthLabel(week * 7 + 3) }),
        hs("div", { className: "cal-arrows", children: [
          h("button", { type: "button", className: "cal-round", "aria-label": "Previous week", onClick: () => shiftWeek(-1), children: h(Icon, { name: "chevL" }) }),
          h("button", { type: "button", className: "cal-round", "aria-label": "Next week", onClick: () => shiftWeek(1), children: h(Icon, { name: "chevR" }) }),
        ] }),
        hs("div", { className: "cal-tools", children: [
          h("div", { className: "cal-views", role: "group", "aria-label": "View", children: VIEWS.map(([ic, label]) =>
            h("button", { type: "button", className: "cal-round", "aria-pressed": view === ic, "aria-label": label, "data-tip": label,
              onClick: () => setView(ic), children: h(Icon, { name: ic }) }, ic)) }),
          h("button", { type: "button", className: "cal-round", "aria-label": "Calendar settings", "data-tip": "Settings", children: h(Icon, { name: "gear" }) }),
        ] }),
      ] }),
      h("div", { className: "cal-rise", style: { "--d": ".08s" }, children:
        h(Board, { week, events, slot: weekSlot, selected, onSelect: select, onSlot: fillSlot }) }),
    ] }),
    hs("aside", { className: "cal-side", "aria-label": "Calendar sidebar", children: [
      hs("div", { className: "cal-actions cal-rise", style: { "--d": ".04s" }, children: [
        hs("button", { type: "button", className: "cal-pill cal-pill--dark", onClick: addTask, children: "Add task" }),
        h("button", { type: "button", className: "cal-pill", children: "Invite" }),
        h("button", { type: "button", className: "cal-round cal-round--white", "aria-label": "More", "data-tip": "More", children: h(Icon, { name: "more" }) }),
      ] }),
      h("div", { className: "cal-rise", style: { "--d": ".12s" }, children:
        h(MiniCal, { week, events, selected, onWeek: shiftWeek, onSelect: select }) }),
      h("div", { className: "cal-rise", style: { "--d": ".18s" }, children: h(Upcoming, {}) }),
      h("div", { className: "cal-rise cal-side__fill", style: { "--d": ".24s" }, children: h(Assistant, { events, day: assistantDay }) }),
    ] }),
  ] });
}
