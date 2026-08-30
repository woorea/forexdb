import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { Pool } from "mysql2/promise";
import { config } from "./config.js";
import { parseCandleLine, ParsedCandle } from "./csvParser.js";

async function insertBatch(pool: Pool, batch: ParsedCandle[]): Promise<void> {
  if (batch.length === 0) return;

  const placeholders = batch.map(() => "(?,?,?,?,?,?)").join(",");
  const values: (string | number)[] = [];

  for (const c of batch) {
    values.push(c.instant, c.open, c.high, c.low, c.close, c.volume);
  }

  const sql = `
    INSERT INTO candles (instant, open, high, low, close, volume)
    VALUES ${placeholders}
    ON DUPLICATE KEY UPDATE
      open = VALUES(open),
      high = VALUES(high),
      low = VALUES(low),
      close = VALUES(close),
      volume = VALUES(volume)
  `;

  await pool.query(sql, values);
}

async function processFile(
  pool: Pool,
  filePath: string,
): Promise<{ inserted: number; skipped: number }> {
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath, { encoding: "utf-8" }),
    crlfDelay: Infinity,
  });

  let batch: ParsedCandle[] = [];
  let inserted = 0;
  let skipped = 0;

  for await (const line of rl) {
    const parsed = parseCandleLine(line, config.nyTimezone);
    if (!parsed) {
      if (line.trim() !== "") skipped++;
      continue;
    }

    batch.push(parsed);

    if (batch.length >= config.batchSize) {
      await insertBatch(pool, batch);
      inserted += batch.length;
      batch = [];
    }
  }

  if (batch.length > 0) {
    await insertBatch(pool, batch);
    inserted += batch.length;
  }

  return { inserted, skipped };
}

export async function importDirectory(pool: Pool): Promise<void> {
  if (!fs.existsSync(config.csvDir)) {
    throw new Error(`The configured dir does not exist: ${config.csvDir}`);
  }

  const files = fs
    .readdirSync(config.csvDir)
    .filter((f) => f.toLowerCase().endsWith(".csv"));

  if (files.length === 0) {
    console.log(`No .csv files found in ${config.csvDir}`);
    return;
  }

  console.log(`Found ${files.length} CSV files om ${config.csvDir}\n`);

  for (const file of files) {
    const fullPath = path.join(config.csvDir, file);
    process.stdout.write(`Procesando ${file} ... `);
    const start = Date.now();
    const { inserted, skipped } = await processFile(pool, fullPath);
    const seconds = ((Date.now() - start) / 1000).toFixed(1);
    console.log(
      `OK (${inserted} rows inserted/updated, ${skipped} invalid lines ignored, ${seconds}s)`,
    );
  }
}
