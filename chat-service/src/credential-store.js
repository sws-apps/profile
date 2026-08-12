import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export function connectionPath() {
  return path.resolve(
    process.env.CREDENTIAL_STORE_PATH ||
      path.join(process.cwd(), ".secrets", "chatgpt-connection.json"),
  );
}

function parseConnection(raw) {
  const connection = JSON.parse(raw);
  if (
    connection?.version !== 1 ||
    typeof connection.credentialCiphertext !== "string" ||
    !connection.credentialCiphertext
  ) {
    throw new Error("The stored ChatGPT connection is invalid");
  }
  return connection;
}

export async function readConnection() {
  let raw = await readFile(connectionPath(), "utf8").catch(() => "");
  if (!raw) {
    const bootstrap = process.env.CHATGPT_CONNECTION_B64?.trim();
    if (!bootstrap) return null;
    raw = Buffer.from(bootstrap, "base64url").toString("utf8");
    const connection = parseConnection(raw);
    await writeConnection(connection);
    return connection;
  }

  return parseConnection(raw);
}

export async function writeConnection(connection) {
  const target = connectionPath();
  const temporary = `${target}.tmp`;
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  await writeFile(temporary, `${JSON.stringify(connection, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  await rename(temporary, target);
}
