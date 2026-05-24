/**
 * Décode file_data Supabase/Postgres (bytea) en Buffer binaire.
 * Formats possibles : \\xHEX, base64, Buffer Node sérialisé JSON, Uint8Array.
 * Ne jamais Buffer.from(string) en UTF-8 sur un DOCX.
 */

function decodeNodeBufferJson(value: unknown, label: string): Buffer | null {
  let record: { type?: string; data?: unknown } | null = null;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed.startsWith("{") || !trimmed.includes('"data"')) {
      return null;
    }
    try {
      record = JSON.parse(trimmed) as { type?: string; data?: unknown };
    } catch {
      return null;
    }
  } else if (typeof value === "object" && value !== null) {
    record = value as { type?: string; data?: unknown };
  }

  if (!record) return null;

  const data = record.data;
  if (Array.isArray(data) && (record.type === "Buffer" || data.every((n) => typeof n === "number"))) {
    return Buffer.from(data as number[]);
  }

  if (typeof data === "string") {
    return decodeSupabaseBytea(data, label);
  }

  return null;
}

export function decodeSupabaseBytea(value: unknown, label = "file_data"): Buffer {
  if (value === null || value === undefined) {
    throw new Error(`${label} : données binaires absentes`);
  }

  if (Buffer.isBuffer(value)) {
    return value;
  }

  if (value instanceof Uint8Array) {
    return Buffer.from(value);
  }

  if (value instanceof ArrayBuffer) {
    return Buffer.from(value);
  }

  const fromNodeJson = decodeNodeBufferJson(value, label);
  if (fromNodeJson) {
    return fromNodeJson;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (trimmed.startsWith("\\x") || trimmed.startsWith("\\X")) {
      const hexDecoded = Buffer.from(trimmed.slice(2), "hex");
      const fromWrapped = decodeNodeBufferJson(hexDecoded.toString("utf8"), label);
      if (fromWrapped) {
        return fromWrapped;
      }
      const fromWrappedBinary = decodeNodeBufferJson(hexDecoded, label);
      if (fromWrappedBinary) {
        return fromWrappedBinary;
      }
      return hexDecoded;
    }

    if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0) {
      return Buffer.from(trimmed, "hex");
    }

    return Buffer.from(trimmed, "base64");
  }

  if (typeof value === "object" && value !== null) {
    const nested = decodeNodeBufferJson(value, label);
    if (nested) {
      return nested;
    }

    const record = value as Record<string, unknown>;

    if (Array.isArray(record.data)) {
      return Buffer.from(record.data as number[]);
    }

    if (typeof record.data === "string") {
      return decodeSupabaseBytea(record.data, label);
    }
  }

  throw new Error(
    `${label} : format binaire non reconnu (${typeof value}). Attendu Buffer, Uint8Array ou chaîne hex/base64.`
  );
}

/** Magic ZIP : PK\x03\x04 (DOCX est un archive ZIP) */
export function assertDocxZipBuffer(buf: Buffer, label = "document"): void {
  if (buf.byteLength < 4) {
    throw new Error(
      `${label} : fichier trop petit (${buf.byteLength} octet(s), en-tête ZIP attendu PK\\x03\\x04)`
    );
  }

  const isPk =
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    buf[2] === 0x03 &&
    buf[3] === 0x04;

  if (!isPk) {
    const hexHead = buf.subarray(0, 16).toString("hex");
    const textHead = buf
      .subarray(0, Math.min(32, buf.byteLength))
      .toString("utf8")
      .replace(/[^\x20-\x7e]/g, ".");

    throw new Error(
      `${label} : en-tête ZIP invalide (attendu 504b0304, reçu ${hexHead}). ` +
        `Début du flux : "${textHead}". Le bytea Supabase est peut-être mal décodé.`
    );
  }
}

export function isDocxZipBuffer(buf: Buffer): boolean {
  return (
    buf.byteLength >= 4 &&
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    buf[2] === 0x03 &&
    buf[3] === 0x04
  );
}
