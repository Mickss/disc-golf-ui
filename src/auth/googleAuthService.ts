import config from "../config";

export async function authenticateWithGoogleIdToken(
  idToken: string,
  authServiceUrl: string = config.authServiceUrl,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  if (!idToken || !idToken.trim()) {
    throw new Error("MISSING_ID_TOKEN");
  }

  const response = await fetchImpl(`${authServiceUrl}/public/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ idToken }),
  });

  if (!response.ok) {
    throw new Error(`GOOGLE_AUTH_HTTP_${response.status}`);
  }
}
