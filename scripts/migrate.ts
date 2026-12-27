import { getPool } from "../src/db/pool";
import { runMigrations } from "../src/db/migrate";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn("⚠️  DATABASE_URL មិនទាន់កំណត់ - រំលង migration (ប្រព័ន្ធនឹង migrate ស្វ័យប្រវត្តិពេលដំណើរការលើកដំបូង)");
    return;
  }
  const pool = getPool();
  const { applied } = await runMigrations(pool);
  console.log(applied.length ? `✅ Migration បានដំណើរការ: ${applied.join(", ")}` : "✅ Database ទាន់សម័យរួចហើយ");
  await pool.end();
}
main().catch((e) => {
  console.error("❌ Migration បរាជ័យ:", e);
  process.exit(1);
});
