type CupResult = { r?: unknown };
type CupRecord = {
  esito90?: CupResult;
  scarto90?: CupResult;
  extra?: CupResult;
  winner?: CupResult;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * True only when the four stored real-result fields match Inter 1–2 Lazio.
 * This is a pure validation helper: it does not mutate or normalize cloud data.
 */
export function canCloseSupercoppa(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const cup = value as CupRecord;
  const fields: CupResult[] = [cup.esito90, cup.scarto90, cup.extra, cup.winner];
  if (fields.some(field => !isRecord(field) || field.r === "" || field.r === null || field.r === undefined)) {
    return false;
  }
  return cup.esito90?.r === "2" &&
    (cup.scarto90?.r === "-1" || cup.scarto90?.r === "-1.0") &&
    cup.extra?.r === "No" &&
    cup.winner?.r === "Lazio";
}
