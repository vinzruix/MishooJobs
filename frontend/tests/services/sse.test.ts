import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { startJobStream } from "../../src/services/sse";

describe("startJobStream", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("extracts JSON message from 503 proxy error response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      body: null,
      text: async () =>
        JSON.stringify({
          error: "BackendUnavailable",
          message: "El servidor backend no está disponible en http://localhost:8000.",
        }),
    } as unknown as Response);

    const onError = vi.fn();
    startJobStream({ query: "Python Junior" }, { onError });

    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
    });

    expect(onError.mock.calls[0][0].message).toBe(
      "El servidor backend no está disponible en http://localhost:8000. (HTTP 503)"
    );
  });

  it("falls back to HTTP status error when response body is empty or non-JSON", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      body: null,
      text: async () => "",
    } as unknown as Response);

    const onError = vi.fn();
    startJobStream({ query: "Python Junior" }, { onError });

    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
    });

    expect(onError.mock.calls[0][0].message).toBe("Error en el servidor: HTTP 500");
  });
});
