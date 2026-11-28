import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";


const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(here, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const file = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(file).href, context);
    }
    return nextResolve(specifier, context);
  },
});

test("apiRequest throws ApiError when the HTTP response is not ok", async () => {
  const errorBody = { message: "Nope", details: { email: "bad" } };
  globalThis.fetch = async () =>
    new Response(JSON.stringify(errorBody), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });

  const { ApiError, apiRequest } = await import("./client.ts");

  let resolved;
  try {
    resolved = await apiRequest("/api/example");
  } catch (error) {
    assert.ok(error instanceof ApiError, "expected an ApiError");
    assert.equal(error.status, 500);
    assert.equal(error.message, "Nope");
    assert.deepEqual(error.details, { email: "bad" });
    return;
  }

  assert.fail(
    `expected ApiError { status: 500, message: "Nope", details: { email: "bad" } }, but apiRequest resolved with ${JSON.stringify(resolved)}`,
  );
});

