import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SERVICE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function codexEntrypoint() {
  const entrypoint = path.join(
    SERVICE_ROOT,
    "node_modules",
    "@openai",
    "codex",
    "bin",
    "codex.js",
  );
  if (!existsSync(entrypoint)) {
    throw new Error("The bundled Codex executable is unavailable");
  }
  return entrypoint;
}

export function childEnvironment(codexHome) {
  const environment = {
    CODEX_HOME: codexHome,
    HOME: codexHome,
    NODE_ENV: "production",
  };
  for (const key of ["PATH", "TMPDIR", "TEMP", "TMP", "SystemRoot", "WINDIR"]) {
    if (process.env[key]) environment[key] = process.env[key];
  }
  return environment;
}

export class CodexAppServer extends EventEmitter {
  constructor(codexHome) {
    super();
    this.pending = new Map();
    this.nextId = 1;
    this.stdoutBuffer = "";
    this.closed = false;
    this.child = spawn(
      process.execPath,
      [
        codexEntrypoint(),
        "app-server",
        "--config",
        'cli_auth_credentials_store="file"',
        "--config",
        'forced_login_method="chatgpt"',
        "--config",
        "features.apps=false",
        "--config",
        "features.plugins=false",
        "--config",
        'web_search="disabled"',
      ],
      { env: childEnvironment(codexHome), stdio: ["pipe", "pipe", "pipe"] },
    );

    this.child.stdout.setEncoding("utf8");
    this.child.stdout.on("data", (chunk) => this.consumeStdout(chunk));
    this.child.stderr.resume();
    this.child.once("error", () =>
      this.shutdown(new Error("Codex could not start")),
    );
    this.child.once("exit", (code) => {
      if (!this.closed) {
        this.shutdown(
          new Error(`Codex stopped unexpectedly (${code ?? "unknown"})`),
        );
      }
    });
  }

  async initialize() {
    await this.request("initialize", {
      clientInfo: {
        name: "kathervera-portfolio",
        title: "Kat Arbiz Portfolio Chat",
        version: "0.1.0",
      },
      capabilities: {
        experimentalApi: false,
        requestAttestation: false,
        mcpServerOpenaiFormElicitation: false,
      },
    });
    this.notify("initialized", {});
  }

  request(method, params, timeoutMs = 30_000) {
    if (this.closed) return Promise.reject(new Error("Codex connection is closed"));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Codex request timed out: ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timeout });
      this.write({ id, method, params });
    });
  }

  notify(method, params) {
    if (!this.closed) this.write({ method, params });
  }

  waitForNotification(method, predicate, timeoutMs) {
    return new Promise((resolve, reject) => {
      const listener = (params) => {
        if (!predicate(params)) return;
        cleanup();
        resolve(params);
      };
      const closedListener = (error) => {
        cleanup();
        reject(error);
      };
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error("ChatGPT authorization timed out"));
      }, timeoutMs);
      const cleanup = () => {
        clearTimeout(timeout);
        this.off(method, listener);
        this.off("closed", closedListener);
      };
      this.on(method, listener);
      this.on("closed", closedListener);
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.child.kill("SIGTERM");
    this.rejectPending(new Error("Codex connection closed"));
    this.emit("closed", new Error("Codex connection closed"));
  }

  write(message) {
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  consumeStdout(chunk) {
    this.stdoutBuffer += chunk;
    let newline = this.stdoutBuffer.indexOf("\n");
    while (newline >= 0) {
      const line = this.stdoutBuffer.slice(0, newline).trim();
      this.stdoutBuffer = this.stdoutBuffer.slice(newline + 1);
      if (line) this.consumeMessage(line);
      newline = this.stdoutBuffer.indexOf("\n");
    }
  }

  consumeMessage(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }

    if (typeof message.id === "number" && ("result" in message || message.error)) {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      clearTimeout(pending.timeout);
      if (message.error) {
        pending.reject(new Error(message.error.message || "Codex request failed"));
      } else {
        pending.resolve(message.result);
      }
      return;
    }

    if (message.method && typeof message.id === "number") {
      this.write({
        id: message.id,
        error: { code: -32601, message: "Interactive requests are disabled" },
      });
      return;
    }
    if (message.method) this.emit(message.method, message.params);
  }

  rejectPending(error) {
    for (const request of this.pending.values()) {
      clearTimeout(request.timeout);
      request.reject(error);
    }
    this.pending.clear();
  }

  shutdown(error) {
    if (this.closed) return;
    this.closed = true;
    this.rejectPending(error);
    this.emit("closed", error);
  }
}
