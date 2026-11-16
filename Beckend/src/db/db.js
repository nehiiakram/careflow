
import dns from 'node:dns/promises';
dns.setServers(['1.1.1.1', '8.8.8.8']);

import mongoose from "mongoose";
import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const envPath = resolve(backendDirectory, ".env");
const envResult = dotenv.config({ path: envPath });
if (envResult.error && envResult.error.code !== "ENOENT") {
  throw envResult.error;
}

async function main() {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    const error = new Error(`Missing required MongoDB variable MONGO_URI. Add it to ${envPath} or set it in the process environment.`);
    error.code = "MISSING_MONGO_URI";
    throw error;
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to DB");
}

export default main;
