import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Envioronment variable not found: ${name} (review the .env file)`,
    );
  }
  return value;
}

export const config = {
  csvDir: path.resolve(required("CSV_DIR")),
  nyTimezone: process.env.NY_TIMEZONE || "America/New_York",
  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: required("MYSQL_USER"),
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "usdeur",
  },
  batchSize: Number(process.env.BATCH_SIZE || 1000),
};
