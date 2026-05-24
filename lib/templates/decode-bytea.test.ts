import {
  assertDocxZipBuffer,
  decodeSupabaseBytea,
  isDocxZipBuffer,
} from "@/lib/templates/decode-bytea";

describe("decodeSupabaseBytea", () => {
  const pkZip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x0a, 0x0b]);

  it("décode \\xHEX Postgres (binaire direct)", () => {
    const hex = `\\x${pkZip.toString("hex")}`;
    const buf = decodeSupabaseBytea(hex);
    expect(buf.equals(pkZip)).toBe(true);
  });

  it("décode \\xHEX contenant un Buffer Node JSON", () => {
    const json = JSON.stringify({ type: "Buffer", data: [...pkZip] });
    const hex = `\\x${Buffer.from(json, "utf8").toString("hex")}`;
    const buf = decodeSupabaseBytea(hex);
    expect(buf.equals(pkZip)).toBe(true);
  });

  it("décode hex sans préfixe", () => {
    const buf = decodeSupabaseBytea(pkZip.toString("hex"));
    expect(buf.equals(pkZip)).toBe(true);
  });

  it("décode base64", () => {
    const buf = decodeSupabaseBytea(pkZip.toString("base64"));
    expect(buf.equals(pkZip)).toBe(true);
  });

  it("accepte Buffer et Uint8Array", () => {
    expect(decodeSupabaseBytea(pkZip).equals(pkZip)).toBe(true);
    expect(decodeSupabaseBytea(new Uint8Array(pkZip)).equals(pkZip)).toBe(true);
  });

  it("décode Buffer Node sérialisé en JSON", () => {
    const json = JSON.stringify({ type: "Buffer", data: [...pkZip] });
    const buf = decodeSupabaseBytea(json);
    expect(buf.equals(pkZip)).toBe(true);
  });

  it("décode objet { type: Buffer, data: number[] }", () => {
    const buf = decodeSupabaseBytea({ type: "Buffer", data: [...pkZip] });
    expect(buf.equals(pkZip)).toBe(true);
  });
});

describe("assertDocxZipBuffer", () => {
  it("valide PK\\x03\\x04", () => {
    const buf = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
    expect(() => assertDocxZipBuffer(buf)).not.toThrow();
    expect(isDocxZipBuffer(buf)).toBe(true);
  });

  it("rejette un flux JSON", () => {
    const buf = Buffer.from('{"error":"oops"}');
    expect(() => assertDocxZipBuffer(buf, "test")).toThrow(/504b0304/);
    expect(isDocxZipBuffer(buf)).toBe(false);
  });
});
