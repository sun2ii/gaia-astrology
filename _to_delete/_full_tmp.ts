import { calculateChart } from "@/lib/practice/chart";
import { buildReading } from "@/lib/practice/reading";
import { SAMPLE_BIRTH } from "@/lib/practice/sample";
import { SIGN_MEANING, HOUSE_MEANING, BODY_MEANING } from "@/lib/astrology/interpretations";
const r: any = calculateChart(SAMPLE_BIRTH);
const c = r.chart;
console.log("ASC", c.angles.ascendant.sign, c.angles.ascendant.degree.toFixed(1), "MC", c.angles.midheaven.sign, c.angles.midheaven.degree.toFixed(1));
for (const p of c.planets) console.log("P", p.body, p.zodiac.sign, p.zodiac.degree.toFixed(1), "house", p.house?.number, p.retrograde ? "R" : "", "|", SIGN_MEANING[p.zodiac.sign as keyof typeof SIGN_MEANING].element, SIGN_MEANING[p.zodiac.sign as keyof typeof SIGN_MEANING].mode);
for (const h of c.houses) console.log("H", h.number, h.sign, "|", HOUSE_MEANING[h.number].theme, "|", c.planets.filter((p: any) => p.house?.number === h.number).map((p: any) => p.body).join(","));
for (const a of [...c.aspects].sort((x: any, y: any) => x.orb - y.orb)) console.log("A", a.bodies.join("-"), a.name, "orb", a.orb.toFixed(1));
for (const s of Object.keys(SIGN_MEANING)) console.log("S", s, JSON.stringify(SIGN_MEANING[s as keyof typeof SIGN_MEANING]));
for (const b of Object.keys(BODY_MEANING)) console.log("B", b, BODY_MEANING[b as keyof typeof BODY_MEANING].role, "|", BODY_MEANING[b as keyof typeof BODY_MEANING].short);
const ch = buildReading({ result: r, name: "Ben", now: new Date() });
for (const id of ["balance", "transits"]) { const x = ch.find((k) => k.id === id)!; console.log("##", id, x.lede); x.facts.forEach((f) => console.log("  F", f.label, "=", f.value)); x.interpretation.forEach((i) => console.log("  I", i)); }
