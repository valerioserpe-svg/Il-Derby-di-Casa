type Participant = "v" | "c";

type Match = {
  id?: string | number;
  time?: unknown;
  rh?: unknown;
  ra?: unknown;
};

type ExistingVolante = {
  day?: unknown;
  uses?: Record<string, unknown>;
};

export function canUseVolanteSession(
  role: unknown,
  sessionParticipant: unknown,
  selectedParticipant: unknown,
  pick: unknown,
): boolean {
  const validParticipant = selectedParticipant === "v" || selectedParticipant === "c";
  const validPick = pick === "1" || pick === "X" || pick === "2";
  return role === "player" && validParticipant &&
    (sessionParticipant === null || sessionParticipant === selectedParticipant) && validPick;
}

export type VolanteDecision =
  | { allowed: true; remaining: number }
  | { allowed: false; status: number; message: string };

function validScore(value: unknown): boolean {
  return value !== "" && value !== null && value !== undefined &&
    Number.isInteger(Number(value)) && Number(value) >= 0;
}

/** Resolve the season's local kickoff clock in Europe/Rome. */
export function kickoffTimestamp(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /(\d{1,2})\/(\d{1,2})\s+(\d{1,2})[:.](\d{2})/.exec(value);
  if (!match) return null;
  const [day, month, hour, minute] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const year = month >= 7 ? 2026 : 2027;
  const wanted = Date.UTC(year, month - 1, day, hour, minute);
  let candidate = wanted;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(candidate))
        .filter(part => part.type !== "literal")
        .map(part => [part.type, Number(part.value)]),
    );
    candidate += wanted - Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(candidate))
      .filter(part => part.type !== "literal")
      .map(part => [part.type, Number(part.value)]),
  );
  return parts.year === year && parts.month === month && parts.day === day &&
      parts.hour === hour && parts.minute === minute ? candidate : null;
}

/** Validate a personal bonus use without mutating server-owned state. */
export function checkVolanteUse(
  match: Match,
  participant: Participant,
  current: ExistingVolante | null | undefined,
  day: unknown,
  now: number,
): VolanteDecision {
  if (match.id === null || match.id === undefined) {
    return { allowed: false, status: 404, message: "Partita non trovata" };
  }
  const start = kickoffTimestamp(match.time);
  if (start === null || now < start || (validScore(match.rh) && validScore(match.ra))) {
    return {
      allowed: false,
      status: 423,
      message: "Il bonus è disponibile soltanto durante una partita iniziata e non terminata",
    };
  }
  const usesObject = current && current.day === day && current.uses && typeof current.uses === "object"
      ? current.uses : {};
  const uses = Array.isArray(usesObject[participant]) ? usesObject[participant] as Array<{matchId?: unknown}> : [];
  if (uses.length >= 2 || uses.some(entry => String(entry?.matchId) === String(match.id))) {
    return { allowed: false, status: 409, message: "Utilizzi esauriti o già usati su questa partita" };
  }
  return { allowed: true, remaining: 2 - uses.length };
}
