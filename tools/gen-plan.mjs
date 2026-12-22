// Builds plan.json (for the Hadeed iPhone widget) from the dated plan in index.html.
// Run: node tools/gen-plan.mjs  — then commit plan.json.
import fs from "node:fs"; import vm from "node:vm";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => !/"use strict"/.test(s.slice(0, 200)));
const ctx = vm.createContext({ console, window: {}, document: { querySelector: () => null }, navigator: {}, localStorage: { getItem: () => null, setItem() {} } });
for (const b of blocks) new vm.Script(b).runInContext(ctx);
const { PLAN, RACE } = vm.runInContext("({ PLAN, RACE })", ctx);
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
const TYPE = { upper: "upper", lower: "lower", run: "run", rest: "rest", power: "power" };
function parts(d) {
  const p = [], bl = d.blocks || [];
  bl.filter(b => !b.after).forEach(b => p.push(b.title + " " + b.mins + " min"));
  if (d.run) p.push(d.run.card || "Run");
  if (d.lifts) p.push("Gym · " + d.lifts.length + " lifts");
  bl.filter(b => b.after).forEach(b => p.push(b.title + " " + b.mins + " min"));
  return p.slice(0, 4);
}
const all = Object.assign({}, RACE.days, PLAN.days);           // PLAN wins, as in the app
const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const lo = new Date(Date.parse(today) - 14 * 864e5).toISOString().slice(0, 10);
/* Target race (Garmin primary event). Race week is planned after the 26 Dec check. */
const race = { name: "Al Kout Run 5K", short: "Al Kout 5K", date: "2027-01-09", start: "08:00", place: "Fahaheel",
  phases: [{ name: "Rest", from: "2026-12-20", to: "2026-12-26" }, { name: "Run-walk", from: "2026-12-27", to: "2027-01-02" }, { name: "Race week", from: "2027-01-03", to: "2027-01-09" }] };
const WEEK = { "Rest": "No-run week", "Run-walk": "Week 2 · run-walk", "Race week": "Race week" };
const days = {};
for (const k of Object.keys(all).sort()) {
  if (k < lo) continue;
  const d = all[k];
  const ph = race.phases.find(x => k >= x.from && k <= x.to);
  days[k] = { name: d.race && d.race.race ? d.short : d.lines[0], sub: d.race && d.race.race ? "Race" : cap(d.lines[1] || ""), type: TYPE[d.cat] || "rest",
    week: ph ? WEEK[ph.name] : (d.kind || [])[0] || "", parts: parts(d) };
}
days[race.date] = days[race.date] || { name: race.name, sub: race.start + " · " + race.place, type: "power", week: "Race day", parts: ["Start " + race.start] };
fs.writeFileSync(new URL("../plan.json", import.meta.url), JSON.stringify({ updated: today, race, days }, null, 1) + "\n");
console.log(Object.keys(days).length + " days, " + Object.keys(days)[0] + " → " + Object.keys(days).slice(-1)[0]);
