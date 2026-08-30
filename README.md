# forexdb

A TypeScript importer that reads OHLC candle CSV files and loads them into MySQL.

It reads `.csv` files with candles in this format:

```
20180101 170000;1.200370;1.201000;1.200370;1.201000;0
```

(`date time;open;high;low;close;volume`), interprets the date/time as
**New York** local time, and stores it in MySQL already converted to
**UTC**, correctly accounting for daylight saving time (DST) on each
specific date.

## Requirements

- [Node.js](https://nodejs.org) 18 or later
- [pnpm](https://pnpm.io)
- A reachable MySQL server, with a user that has permission to create
  databases

## Installation

```bash
git clone <this-repo-url>
cd forexdb
pnpm install
```

The first time you install dependencies, pnpm may block the build scripts
of some native packages (such as `esbuild`, used by `tsx`). If you see an
`ERR_PNPM_IGNORED_BUILDS` warning, approve them with:

```bash
pnpm approve-builds
```

## Configuration

Copy the example file and fill in your own values:

```bash
cp .env.example .env
```

Available variables:

| Variable         | Required | Default            | Description                                               |
| ---------------- | :------: | ------------------ | --------------------------------------------------------- |
| `CSV_DIR`        |   Yes    | —                  | Path to the folder containing the `.csv` files to import  |
| `NY_TIMEZONE`    |    No    | `America/New_York` | Timezone the CSV dates are written in                     |
| `MYSQL_HOST`     |    No    | `localhost`        | MySQL server host                                         |
| `MYSQL_PORT`     |    No    | `3306`             | MySQL server port                                         |
| `MYSQL_USER`     |   Yes    | —                  | MySQL user                                                |
| `MYSQL_PASSWORD` |    No    | _(empty)_          | MySQL password                                            |
| `MYSQL_DATABASE` |    No    | `usdeur`           | Database name (created automatically if it doesn't exist) |
| `BATCH_SIZE`     |    No    | `1000`             | Number of rows inserted per batch                         |

Example `.env`:

```
CSV_DIR=C:\path\to\your\csv
NY_TIMEZONE=America/New_York

MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=usdeur

BATCH_SIZE=1000
```

## Usage

**Development mode** (runs the TypeScript directly, via `tsx`):

```bash
pnpm dev
```

**Build and run as JS** (recommended for large imports or production):

```bash
pnpm build
pnpm start
```

The script, in order:

1. Connects to MySQL and creates the database set in `MYSQL_DATABASE` if
   it doesn't already exist.
2. Creates the `candles` table if it doesn't already exist.
3. Reads all `.csv` files in `CSV_DIR`.
4. For each line, converts the NY date/time to UTC and inserts it into
   MySQL in batches.
5. Prints progress to the console, including how many rows were
   inserted/updated per file.

You can re-run the script as many times as you like (for example after
adding new files): it won't create duplicate rows — it will update them
instead, thanks to the `instant` primary key.

## Database schema

```sql
CREATE TABLE candles (
  instant DATETIME NOT NULL PRIMARY KEY,  -- UTC date/time (ISO format)
  open    DECIMAL(18,6) NOT NULL,
  high    DECIMAL(18,6) NOT NULL,
  low     DECIMAL(18,6) NOT NULL,
  close   DECIMAL(18,6) NOT NULL,
  volume  BIGINT NOT NULL DEFAULT 0
);
```

> **Note:** the database name itself identifies the instrument (currency
> pair). If you need to import several different instruments, use a
> different `MYSQL_DATABASE` for each one (running the script once per
> instrument, with a separate `.env` or by overriding the environment
> variable on each run).

## Project structure

```
forexdb/
├── .env.example       # configuration template
├── .gitignore
├── package.json
├── tsconfig.json
├── README.md
└── src/
    ├── config.ts       # loads and validates environment variables
    ├── db.ts           # MySQL connection, database and table creation
    ├── csvParser.ts    # per-line parsing + NY -> UTC conversion
    ├── importer.ts      # walks the directory and inserts in batches
    └── index.ts          # entry point
```

## Tech stack

- **TypeScript** — run with [`tsx`](https://github.com/privatenumber/tsx)
  in development (compatible with TypeScript 7)
- **[date-fns](https://date-fns.org/) + [date-fns-tz](https://github.com/marnusw/date-fns-tz)**
  — NY-to-UTC conversion that correctly accounts for daylight saving time (DST)
- **[mysql2](https://github.com/sidorares/node-mysql2)** — MySQL client with
  promise support and connection pooling
- **[dotenv](https://github.com/motdotla/dotenv)** — loads configuration
  from `.env`

## License

MIT
