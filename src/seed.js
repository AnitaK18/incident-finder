import { readFile } from "node:fs/promises";
import { resetIncidents } from "./search.js";

const incidents = JSON.parse(
  await readFile(new URL("../data/incidents.json", import.meta.url), "utf8"),
);
const count = await resetIncidents(incidents);
console.log(`Завантажено ${count} інцидентів`);
