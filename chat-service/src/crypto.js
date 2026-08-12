import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";

function localKeyPath() {
  return path.resolve(process.cwd(), ".secrets", "encryption.key");
}

function keyMaterial() {
  if (process.env.ENCRYPTION_KEY) return process.env.ENCRYPTION_KEY;

  if (process.env.NODE_ENV === "production") {
    throw new Error("ENCRYPTION_KEY is required in production");
  }

  const keyPath = localKeyPath();
  if (!existsSync(keyPath)) {
    mkdirSync(path.dirname(keyPath), { recursive: true, mode: 0o700 });
    writeFileSync(keyPath, randomBytes(32).toString("base64url"), {
      encoding: "utf8",
      mode: 0o600,
    });
  }
  return readFileSync(keyPath, "utf8").trim();
}

function encryptionKey() {
  return createHash("sha256").update(keyMaterial()).digest();
}

export function encryptSecret(secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  return [
    VERSION,
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(":");
}

export function decryptSecret(encrypted) {
  const [version, ivText, authTagText, ciphertextText, ...extra] =
    String(encrypted).split(":");
  if (
    version !== VERSION ||
    !ivText ||
    !authTagText ||
    !ciphertextText ||
    extra.length
  ) {
    throw new Error("Invalid encrypted credential format");
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    encryptionKey(),
    Buffer.from(ivText, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(authTagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
