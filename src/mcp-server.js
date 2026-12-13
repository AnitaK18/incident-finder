import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { CATEGORIES, addIncident, findSimilar } from "./search.js";

const server = new McpServer({ name: "incident-finder", version: "1.0.0" });

server.registerTool(
  "find_similar_incidents",
  {
    description: "Шукає в базі схожі логістичні інциденти за описом проблеми і показує, як їх вирішили",
    inputSchema: {
      description: z.string().min(3),
      limit: z.number().int().min(1).max(10).optional(),
    },
  },
  async ({ description, limit }) => {
    const incidents = await findSimilar(description, limit);
    return { content: [{ type: "text", text: JSON.stringify(incidents, null, 2) }] };
  },
);

server.registerTool(
  "add_incident",
  {
    description: "Додає вирішений інцидент у базу. Викликати тільки після того, як користувач підтвердив рішення",
    inputSchema: {
      title: z.string(),
      description: z.string(),
      category: z.enum(CATEGORIES),
      solution: z.string(),
      cause: z.string().optional(),
      resolutionTime: z.string().optional().describe("Скільки часу зайняло вирішення, наприклад 5 годин"),
      date: z.string().optional().describe("Дата у форматі YYYY-MM-DD, за замовчуванням сьогодні"),
    },
  },
  async (input) => {
    const incident = await addIncident(input);
    return { content: [{ type: "text", text: JSON.stringify(incident, null, 2) }] };
  },
);

await server.connect(new StdioServerTransport());
