import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { findSimilar, resetIncidents } from "../src/search.js";

process.env.DB_PATH = await mkdtemp(join(tmpdir(), "incidents-"));

const serverPath = fileURLToPath(new URL("../src/mcp-server.js", import.meta.url));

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

const client = new Client({ name: "incident-finder-test", version: "1.0.0" });

before(async () => {
  await resetIncidents([truck, customs, payment]);
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [serverPath],
    env: { ...process.env },
    stderr: "ignore",
  }));
});

after(() => client.close());

test("two tools", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ["add_incident", "find_similar_incidents"]);
});

test("add_incident describes date format", async () => {
  const { tools } = await client.listTools();
  const { date } = tools.find(t => t.name === "add_incident").inputSchema.properties;
  assert.match(date.description ?? "", /YYYY-MM-DD/);
});

test("find_similar_incidents finds the truck", async () => {
  const r = await client.callTool({ name: "find_similar_incidents", arguments: { description: "Вантажівка стала через поломку двигуна" } });
  assert.equal(JSON.parse(r.content[0].text)[0].title, "Поломка фури на трасі");
});

test("add_incident adds incident", async () => {
  const r = await client.callTool({ name: "add_incident", arguments: {
    title: "Пробите колесо під Полтавою", description: "На трасі М-03 біля Полтави пробило колесо напівпричепа",
    category: "Транспорт", solution: "Замінили колесо на запасне" } });
  assert.ok(!r.isError);
  assert.equal((await findSimilar("колесо пробите біля Полтави"))[0].title, "Пробите колесо під Полтавою");
});

test("add_incident with empty title returns error", async () => {
  const r = await client.callTool({ name: "add_incident", arguments: {
    title: "   ", description: "Опис", category: "Склад", solution: "Рішення" } });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /title/);
});
