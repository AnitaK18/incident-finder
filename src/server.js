import { createApp } from "./app.js";
import { embed } from "./search.js";

const PORT = 3001;
const HOST = "127.0.0.1";

await embed("прогрів моделі");
createApp().listen(PORT, HOST, () => {
  console.log(`API: http://localhost:${PORT}`);
});
