import mongoose from "mongoose";
import { app } from "./app.js";
import { config } from "./config.js";

async function startServer(): Promise<void> {
  await mongoose.connect(config.mongoUri);
  app.listen(config.port, () => {
    console.log(`API running on http://localhost:${config.port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Server failed to start", error);
  process.exit(1);
});
