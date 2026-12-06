// Verifiable certificates (PRD AS09). The server signs what the certificate says with HMAC-SHA256;
// anyone can check a certificate at /verify, which asks the server whether the signature matches.

export interface CertPayload {
  /** Certificate id (the run id). */
  id: string;
  name: string;
  simulation: string;
  score: number;
  grade: string;
  level?: number;
  /** Date the trainer approved the result (YYYY-MM-DD). */
  date: string;
  approvedBy: string;
}

export const encodeCert = (p: CertPayload) =>
  Buffer.from(JSON.stringify(p)).toString("base64url");
export function decodeCert(d: string): CertPayload | null {
  try {
    const p = JSON.parse(
      Buffer.from(d, "base64url").toString("utf-8"),
    ) as CertPayload;
    return p && typeof p.id === "string" && typeof p.name === "string"
      ? p
      : null;
  } catch {
    return null;
  }
}

/** Short code printed on the certificate: groups of the signature. */
export const certCode = (sig: string) =>
  sig
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 12)
    .toUpperCase()
    .match(/.{1,4}/g)!
    .join("-");
