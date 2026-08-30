import { parse, isValid } from "date-fns";
import { fromZonedTime, formatInTimeZone } from "date-fns-tz";

export interface ParsedCandle {
  instant: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function parseCandleLine(
  line: string,
  timezone: string,
): ParsedCandle | null {
  const trimmed = line.trim();
  if (trimmed === "") return null;

  const parts = trimmed.split(";");
  if (parts.length < 6) return null;

  const [rawDateTime, openStr, highStr, lowStr, closeStr, volumeStr] = parts;

  const naiveDate = parse(rawDateTime.trim(), "yyyyMMdd HHmmss", new Date());

  if (!isValid(naiveDate)) {
    return null;
  }

  const utcInstant = fromZonedTime(naiveDate, timezone);
  const instant = formatInTimeZone(utcInstant, "UTC", "yyyy-MM-dd'T'HH:mm:ss");

  const open = Number(openStr);
  const high = Number(highStr);
  const low = Number(lowStr);
  const close = Number(closeStr);
  const volume = Number(volumeStr);

  if ([open, high, low, close, volume].some((n) => Number.isNaN(n))) {
    return null;
  }

  return { instant, open, high, low, close, volume };
}
