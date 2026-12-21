import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../config";
import { resolveFavoriteLogin } from "./useCompleteLogin";

describe("resuming a favorite after login", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("only adds the selected tournament and preserves the exact return URL", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    const returnTo = "/events/42?from=calendar#schedule";

    await expect(resolveFavoriteLogin({ favoriteEventId: "42", returnTo })).resolves.toEqual({
      returnTo,
      result: { favoriteEventId: "42", favoriteOutcome: "added" },
    });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`${config.discGolfServiceUrl}/events/42/favorite`, {
      method: "POST",
      credentials: "include",
      body: "{}",
    });
  });

  it.each([undefined, { favoriteEventId: "42", returnTo: "//example.com" }])(
    "does not update favorites without a valid local intent (%j)",
    async (state) => {
      const fetch = vi.fn();
      vi.stubGlobal("fetch", fetch);
      vi.spyOn(console, "warn").mockImplementation(() => {});

      await expect(resolveFavoriteLogin(state)).resolves.toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("returns to the list with a failure result when the update is rejected", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(resolveFavoriteLogin({ favoriteEventId: "42", returnTo: "/" })).resolves.toEqual({
      returnTo: "/",
      result: { favoriteEventId: "42", favoriteOutcome: "failed" },
    });
  });
});
