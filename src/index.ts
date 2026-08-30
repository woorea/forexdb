import { ensureDatabaseAndTable, closePool } from "./db.js";
import { importDirectory } from "./importer.js";
import { config } from "./config.js";

async function main() {
  console.log("== OHLC Importer (NY -> UTC -> MySQL) ===");
  console.log(`CSV Directory: ${config.csvDir}`);
  console.log(`Origin TZ: ${config.nyTimezone}`);
  console.log(
    `MySQL database: ${config.mysql.database}@${config.mysql.host}:${config.mysql.port}\n`,
  );

  const pool = await ensureDatabaseAndTable();
  console.log("Database and table are ready.\n");

  await importDirectory(pool);

  await closePool();
  console.log("\nImport finished.");
}

main().catch((err) => {
  console.error("Error:", err);
  process.exitCode = 1;
});
