import { describe, it, expect, vi } from "vitest";
import { authenticateWithGoogleIdToken } from "./googleAuthService";

describe("authenticateWithGoogleIdToken", () => {
  it("sends POST request with idToken and credentials included", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });

    await authenticateWithGoogleIdToken(
      "sample-google-jwt",
      "http://localhost:24001/api/axion-auth-service",
      mockFetch as unknown as typeof fetch
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:24001/api/axion-auth-service/public/auth/google",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idToken: "sample-google-jwt" }),
      }
    );
  });

  it("throws when idToken is empty", async () => {
    const mockFetch = vi.fn();

    await expect(
      authenticateWithGoogleIdToken("   ", "http://localhost:24001/api/axion-auth-service", mockFetch as unknown as typeof fetch)
    ).rejects.toThrow("MISSING_ID_TOKEN");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("throws with HTTP status when backend rejects token", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });

    await expect(
      authenticateWithGoogleIdToken("bad-jwt", "http://localhost:24001/api/axion-auth-service", mockFetch as unknown as typeof fetch)
    ).rejects.toThrow("GOOGLE_AUTH_HTTP_401");
  });
});
