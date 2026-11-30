import pg from "pg";
import { MIGRATION_SQL } from "../lib/storage/schema";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL before migrating.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query(MIGRATION_SQL);
await client.end();
console.log("Migration applied.");
