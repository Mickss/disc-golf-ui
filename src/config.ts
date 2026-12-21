const apiUrl: string = `${import.meta.env.VITE_API_URL}/api`;
const googleClientId: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

interface ServiceConfig {
  apiUrl: string;
  authServiceUrl: string;
  discGolfServiceUrl: string;
  googleClientId: string;
}

const config: ServiceConfig = {
  apiUrl: apiUrl,
  authServiceUrl: `${apiUrl}/axion-auth-service`,
  discGolfServiceUrl: `${apiUrl}/disc-golf-service`,
  googleClientId: googleClientId,
};

export default config;
