import { readyLibrary, resetStore } from "../lib/store";

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL before seeding.");
  process.exit(1);
}

resetStore();
const memory = await readyLibrary();
const sample = memory.documents.filter((doc) => doc.source === "seed").length;
const extra = memory.documents.length - sample;
console.log(`Seed complete. ${sample} sample notes and ${extra} saved notes are in Postgres.`);
