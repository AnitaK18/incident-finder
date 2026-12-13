# incident-finder

Курсова: довідник інцидентів логістичної компанії. Шукає схожі випадки з минулого і показує, як їх вирішили. Векторна база LanceDB, ембединги через Transformers.js, інтерфейс на React, MCP-сервер для Claude Desktop.

## Запуск

Потрібен Node 22.19+. При першому запуску качається модель (~120 МБ), далі все працює без інтернету.

```
npm install
npm install --prefix client
npm run seed
npm run server
npm run client
```

Інтерфейс: http://localhost:5173. `npm run seed` заливає 40 тестових інцидентів, його можна запускати повторно, щоб скинути базу.

## MCP

Перевірка без Claude: `npm run mcp:inspect`.

Для Claude Desktop дописати в `~/Library/Application Support/Claude/claude_desktop_config.json` (шляхи взяти з `which node` і `pwd`):

```json
{
  "mcpServers": {
    "incident-finder": {
      "command": "/шлях/до/node",
      "args": ["/шлях/до/incident-finder/src/mcp-server.js"]
    }
  }
}
```

Потім перезапустити Claude Desktop.
