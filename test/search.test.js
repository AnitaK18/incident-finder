import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { embed, CATEGORIES, addIncident, findSimilar, listIncidents, resetIncidents } from "../src/search.js";

process.env.DB_PATH = await mkdtemp(join(tmpdir(), "incidents-"));

const searchUrl = new URL("../src/search.js", import.meta.url).href;
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

const truck = {
  title: "Поломка фури на трасі",
  description: "Фура стала на трасі Київ-Львів, перегрівся двигун",
  category: "Транспорт",
  solution: "Викликали евакуатор, вантаж перевантажили в резервну машину",
  date: "2026-03-14",
};
const customs = {
  title: "Затримка на митниці",
  description: "Вантаж затримали на кордоні через відсутність CMR",
  category: "Митниця і документи",
  solution: "Дослали CMR електронно через брокера",
  date: "2025-06-02",
};
const payment = {
  title: "Несплата за перевезення",
  description: "Клієнт не оплатив рахунок за перевезення",
  category: "Клієнт",
  solution: "Призупинили відвантаження до оплати",
  date: "2025-09-20",
};

test("embed returns 384 numbers", async () => {
  const v = await embed("Фура зламалась на трасі");
  assert.equal(v.length, 384);
  assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-3);
});

test("similar texts are closer than different ones", async () => {
  const [a, b, c] = await Promise.all([
    "Фура зламалась на трасі Київ-Львів",
    "Вантажівка стала через поломку двигуна",
    "Клієнт не оплатив рахунок за перевезення",
  ].map(embed));
  assert.ok(dot(a, b) > dot(a, c));
});

test("6 categories", () => {
  assert.deepEqual(CATEGORIES, ["Транспорт", "Митниця і документи", "Вантаж", "Склад", "Клієнт", "Персонал"]);
});

test("search in empty db", async () => {
  assert.deepEqual(await findSimilar("фура"), []);
});

test("addIncident without optional fields", async () => {
  const added = await addIncident({ ...truck, date: undefined });
  assert.equal(added.cause, "");
  assert.equal(added.resolutionTime, "");
  assert.match(added.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(added.id);
  assert.equal("vector" in added, false);
});

test("addIncident with empty title", () =>
  assert.rejects(addIncident({ ...truck, title: "   " }), { code: "VALIDATION", message: /title/ }));

test("addIncident with wrong category and date", async () => {
  await assert.rejects(addIncident({ ...truck, category: "Інше" }), { code: "VALIDATION" });
  await assert.rejects(addIncident({ ...truck, date: "14 березня" }), { code: "VALIDATION" });
});

test("findSimilar puts the similar incident first", async () => {
  assert.equal(await resetIncidents([truck, customs, payment]), 3);
  const results = await findSimilar("Вантажівка стала через поломку двигуна");
  assert.equal(results[0].title, "Поломка фури на трасі");
  assert.ok(results[0].similarity > results[1].similarity && results[0].similarity <= 1);
});

test("findSimilar limit and empty text", async () => {
  assert.equal((await findSimilar("фура", 0)).length, 1);
  assert.equal((await findSimilar("фура", "abc")).length, 3);
  await assert.rejects(findSimilar("  "), { code: "VALIDATION" });
});

test("listIncidents sorts by date", async () => {
  const list = await listIncidents();
  assert.deepEqual(list.map(i => i.date), ["2026-03-14", "2025-09-20", "2025-06-02"]);
  assert.equal("vector" in list[0], false);
});

test("incident from another process is visible", async () => {
  await listIncidents();
  const extra = { ...customs, title: "Затримка на митниці Ягодин" };
  execFileSync(process.execPath, ["--input-type=module", "-e",
    `import { addIncident } from ${JSON.stringify(searchUrl)}; await addIncident(${JSON.stringify(extra)});`]);
  assert.ok((await listIncidents()).some(i => i.title === extra.title));
});
