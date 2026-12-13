import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CATEGORIES, findSimilar, listIncidents, resetIncidents } from "../src/search.js";
import { sampleAlerts } from "../client/src/sampleAlerts.js";

process.env.DB_PATH = await mkdtemp(join(tmpdir(), "incidents-"));

const incidents = JSON.parse(await readFile(new URL("../data/incidents.json", import.meta.url), "utf8"));

const expectedAlertCategories = [
  "Вантаж",
  "Транспорт",
  "Персонал",
  "Клієнт",
  "Клієнт",
  "Митниця і документи",
  "Митниця і документи",
  "Склад",
  "Склад",
  "Вантаж",
];

test("incidents.json has 40 different incidents", () => {
  assert.equal(incidents.length, 40);
  for (const c of CATEGORIES) {
    const n = incidents.filter(i => i.category === c).length;
    assert.ok(n > 0, c);
  }
  assert.equal(new Set(incidents.map(i => i.title)).size, 40);
});

test("dates are in 2025-2026", () => {
  for (const { date } of incidents) assert.ok(date >= "2025-01-01" && date <= "2026-12-31", date);
});

test("10 alerts from 5 sources", () => {
  assert.equal(sampleAlerts.length, 10);
  assert.deepEqual(new Set(sampleAlerts.map(a => a.source)),
    new Set(["GPS-трекер", "Датчик температури", "Облікова система", "Митний брокер", "Склад"]));
  assert.ok(sampleAlerts.some(a => a.text === "Рефрижератор AA1234KI: +9°C у камері, норма до +5°C"));
});

test("seed and truck search", async () => {
  assert.equal(await resetIncidents(incidents), 40);
  assert.equal((await listIncidents()).length, 40);
  const [first] = await findSimilar("Вантажівка стала, двигун перегрівся");
  assert.equal(first.title, "Поломка фури на трасі");
});

test("every alert finds its category", async () => {
  for (const [i, alert] of sampleAlerts.entries()) {
    const top = await findSimilar(alert.text);
    assert.ok(top.some(r => r.category === expectedAlertCategories[i]), alert.text);
  }
});
