import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import * as path from "jsr:@std/path";
import {
  resolveSidecar,
  type ResourceResolverOptions,
} from "./resources.ts";
import { normalizeArch, normalizePlatform } from "./platform.ts";

function foreignExecutableTarget(): { platform: string; arch: string } {
  const platform = Deno.build.os === "linux" ? "darwin" : "linux";
  return { platform, arch: "x64" };
}

function resolverContext(
  root: string,
  target: { platform: string; arch: string },
): ResourceResolverOptions {
  return {
    resourcesDir: path.join(root, "resources"),
    sidecarDir: path.join(root, "sidecar"),
    tempRoot: path.join(root, "temp"),
    ...target,
  };
}

Deno.test("Sidecar refreshes a gone alpha asset from the live release", async () => {
  const root = await Deno.makeTempDir();
  const context = resolverContext(root, foreignExecutableTarget());
  const originalFetch = globalThis.fetch;
  let refreshCalls = 0;
  globalThis.fetch = (input) => {
    const url = String(input);
    if (url === "https://example.test/stale-alpha") {
      return Promise.resolve(new Response("gone", { status: 404 }));
    }
    if (url === "https://example.test/live-alpha") {
      return Promise.resolve(
        new Response(new Uint8Array([0x01, 0x02, 0x03])),
      );
    }
    return Promise.reject(new Error(`unexpected fetch: ${url}`));
  };

  try {
    const result = await resolveSidecar(context, pinned);
    assertEquals(refreshCalls, 1);
    assertEquals(result.cached, false);
    assertEquals(result.version, "alpha-live");
    assertEquals(result.size, 3);
    assertEquals(
      await Deno.readFile(path.join(context.sidecarDir, targetFile)),
      new Uint8Array([0x01, 0x02, 0x03]),
    );
  } finally {
    globalThis.fetch = originalFetch;
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("Sidecar keeps the pinned asset while it is still available", async () => {
  const root = await Deno.makeTempDir();
  const context = resolverContext(root, foreignExecutableTarget());
  const originalFetch = globalThis.fetch;
  let refreshCalls = 0;
  globalThis.fetch = () =>
    Promise.resolve(new Response(new Uint8Array([0x04, 0x05])));

  try {
    const result = await resolveSidecar(context, pinned);
    assertEquals(refreshCalls, 0);
    assertEquals(result.version, "alpha-pinned");
  } finally {
    globalThis.fetch = originalFetch;
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("Sidecar reports the pinned download error when refresh fails", async () => {
  const root = await Deno.makeTempDir();
  const context = resolverContext(root, foreignExecutableTarget());
  const originalFetch = globalThis.fetch;
  let refreshCalls = 0;
  globalThis.fetch = () =>
    Promise.resolve(new Response("gone", { status: 404 }));

  try {
    await assertRejects(
      () => resolveSidecar(context, pinned),
      Error,
      "download failed",
    );
    assertEquals(refreshCalls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    await Deno.remove(root, { recursive: true });
  }
});
