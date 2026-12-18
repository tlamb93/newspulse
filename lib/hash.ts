import { createHash } from "node:crypto";

/** Server/script-only: short stable id for a story cluster. */
export const hash = (s: string, len = 12): string =>
  createHash("sha256").update(s).digest("hex").slice(0, len);
