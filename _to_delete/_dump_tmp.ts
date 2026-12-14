import { calculateChart } from "@/lib/practice/chart";
import { buildReading } from "@/lib/practice/reading";
import { SAMPLE_BIRTH } from "@/lib/practice/sample";
const r = calculateChart(SAMPLE_BIRTH);
if (r.ok) for (const c of buildReading({ result: r, name: "Ben", now: new Date("2026-12-14T04:00:00Z") })) {
  console.log(`\n## ${c.number} ${c.title} [${c.id}] avail=${c.available}\nLEDE: ${c.lede}`);
  c.facts.forEach((f) => console.log(`  F ${f.label} = ${f.value}`));
  c.explain.forEach((p) => console.log(`  E ${p}`));
  c.interpretation.forEach((p) => console.log(`  I ${p}`));
  console.log(`  Q ${c.question}\n  HL ${JSON.stringify(c.highlight)}`);
}
