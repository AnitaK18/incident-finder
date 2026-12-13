import express from "express";
import {
  CATEGORIES,
  addIncident,
  findSimilar,
  listIncidents,
} from "./search.js";

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/api/categories", (req, res) => {
    res.json(CATEGORIES);
  });

  app.get("/api/incidents", async (req, res) => {
    res.json(await listIncidents());
  });

  app.post("/api/incidents", async (req, res) => {
    res.status(201).json(await addIncident(req.body));
  });

  app.post("/api/search", async (req, res) => {
    const { text, limit } = req.body ?? {};
    res.json(await findSimilar(text, limit));
  });

  app.post("/api/alerts", async (req, res) => {
    const { source, text } = req.body ?? {};
    const similar = await findSimilar(text);
    const alert = {
      source: source || "Невідоме джерело",
      text: text.trim(),
      receivedAt: new Date().toISOString(),
    };
    res.json({ alert, similar });
  });

  app.use((err, req, res, next) => {
    if (err.code === "VALIDATION")
      return res.status(400).json({ error: err.message });
    if (err.status >= 400 && err.status < 500)
      return res.status(err.status).json({ error: "Некоректний запит" });
    console.error(err);
    res.status(500).json({ error: "Внутрішня помилка сервера" });
  });

  return app;
}
