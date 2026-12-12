import mongoose from "mongoose";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { buildServices } from "./container.js";

await mongoose.connect(config.mongoUri);
// Unique indexes must exist before traffic arrives: duplicate codes are rejected by the database.
await mongoose.connection.syncIndexes();

createApp(buildServices({ jwtSecret: config.jwtSecret })).listen(config.port, () => {
  console.log(`API listening on http://127.0.0.1:${config.port}`);
});
