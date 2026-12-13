import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CATEGORIES, resetIncidents } from "../src/search.js";
import { createApp } from "../src/app.js";

process.env.DB_PATH = await mkdtemp(join(tmpdir(), "incidents-"));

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

let server;
let base;

before(async () => {
  await resetIncidents([truck, customs, payment]);
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => server.close());

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function get(path) {
  const res = await fetch(base + path);
  return { status: res.status, body: await res.json() };
}

test("categories", async () => {
  const { status, body } = await get("/api/categories");
  assert.equal(status, 200);
  assert.deepEqual(body, CATEGORIES);
});

test("add incident", async () => {
  const { status, body } = await post("/api/incidents", {
    title: "Затримка розвантаження в Києві",
    description: "Отримувач не приймав машину дві години",
    category: "Склад",
    solution: "Домовились про новий слот",
  });
  assert.equal(status, 201);
  assert.ok(body.id);
  assert.equal(body.title, "Затримка розвантаження в Києві");
});

test("add without description - 400", async () => {
  const { status, body } = await post("/api/incidents", { title: "Лише заголовок" });
  assert.equal(status, 400);
  assert.match(body.error, /description/);
});

test("search", async () => {
  const { status, body } = await post("/api/search", { text: "Вантажівка стала через поломку двигуна" });
  assert.equal(status, 200);
  assert.equal(body[0].title, truck.title);
  assert.equal(typeof body[0].similarity, "number");
});

test("search with empty text and big limit", async () => {
  assert.equal((await post("/api/search", { text: "  " })).status, 400);
  assert.equal((await post("/api/search", { text: "фура", limit: 50 })).status, 200);
});

test("alert returns similar incidents", async () => {
  const { status, body } = await post("/api/alerts", {
    source: "Датчик температури",
    text: "Рефрижератор AA1234KI: +9°C у камері, норма до +5°C",
  });
  assert.equal(status, 200);
  assert.equal(body.alert.source, "Датчик температури");
  assert.ok(!Number.isNaN(Date.parse(body.alert.receivedAt)));
  assert.equal(body.similar.length, 3);
});

test("alert without source and with empty text", async () => {
  const { body } = await post("/api/alerts", { text: "Машина не передає координати" });
  assert.equal(body.alert.source, "Невідоме джерело");
  assert.equal((await post("/api/alerts", { text: " " })).status, 400);
});

test("list is sorted newest first", async () => {
  const { status, body } = await get("/api/incidents");
  assert.equal(status, 200);
  const dates = body.map((i) => i.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("broken json - 400", async () => {
  const { status, body } = await post("/api/search", "{");
  assert.equal(status, 400);
  assert.ok(body.error);
});
