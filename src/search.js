import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { pipeline } from "@huggingface/transformers";
import * as lancedb from "@lancedb/lancedb";

const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const TABLE = "incidents";
const DEFAULT_DB_PATH = fileURLToPath(new URL("../db", import.meta.url));

export const CATEGORIES = [
  "Транспорт",
  "Митниця і документи",
  "Вантаж",
  "Склад",
  "Клієнт",
  "Персонал",
];

let extractor;
let connection;

export async function embed(text) {
  if (!extractor) extractor = pipeline("feature-extraction", MODEL, { dtype: "q8" });
  const model = await extractor;
  const output = await model(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}

function connect() {
  if (!connection) {
    connection = lancedb.connect(process.env.DB_PATH || DEFAULT_DB_PATH, { readConsistencyInterval: 0 });
  }
  return connection;
}

async function openTable() {
  const db = await connect();
  const names = await db.tableNames();
  return names.includes(TABLE) ? db.openTable(TABLE) : null;
}

function validationError(fields) {
  const error = new Error(`Не заповнені або некоректні поля: ${fields.join(", ")}`);
  error.code = "VALIDATION";
  return error;
}

const clean = (value) => (typeof value === "string" ? value.trim() : "");

function normalize(input = {}) {
  const incident = {
    title: clean(input.title),
    description: clean(input.description),
    category: clean(input.category),
    cause: clean(input.cause),
    solution: clean(input.solution),
    resolutionTime: clean(input.resolutionTime),
    date: clean(input.date) || new Date().toLocaleDateString("sv-SE"),
  };

  const invalid = ["title", "description", "category", "solution"].filter((field) => !incident[field]);
  if (incident.category && !CATEGORIES.includes(incident.category)) invalid.push("category");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(incident.date)) invalid.push("date");
  if (invalid.length) throw validationError(invalid);

  return incident;
}

async function toRow(input) {
  const incident = { id: randomUUID(), ...normalize(input) };
  incident.vector = await embed(`${incident.title}. ${incident.description}`);
  return incident;
}

export async function addIncident(input) {
  const row = await toRow(input);

  const table = await openTable();

  if (table) {
    await table.add([row]);
  } else {
    const db = await connect();
    await db.createTable(TABLE, [row]);
  }

  delete row.vector;
  return row;
}

export async function findSimilar(text, limit = 3) {
  const query = clean(text);
  if (!query) throw validationError(["text"]);

  let count = parseInt(limit);
  if (isNaN(count)) count = 3;
  if (count < 1) count = 1;
  if (count > 10) count = 10;

  const table = await openTable();
  if (!table) return [];

  const rows = await table
    .search(await embed(query))
    .distanceType("cosine")
    .limit(count)
    .toArray();
  return rows.map(({ vector, _distance, ...incident }) => ({
    ...incident,
    similarity: Math.round((1 - _distance) * 100) / 100,
  }));
}

export async function listIncidents() {
  const table = await openTable();

  if (!table) {
    return [];
  }

  const rows = await table.query().toArray();

  return rows.map(({ vector, ...incident }) => incident).sort((a, b) => b.date.localeCompare(a.date));
}

export async function resetIncidents(items) {
  const rows = [];

  for (const item of items) {
    rows.push(await toRow(item));
  }

  const db = await connect();
  await db.createTable(TABLE, rows, { mode: "overwrite" });

  return rows.length;
}
