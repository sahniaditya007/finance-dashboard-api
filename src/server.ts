import "dotenv/config";
import { getEnv } from "./config/env";
import { createApp } from "./app";

const app = createApp();
const { PORT } = getEnv();

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
