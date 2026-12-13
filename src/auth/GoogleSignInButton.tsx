import React, { useEffect, useRef } from "react";
import { Box, Divider, Link, Typography } from "@mui/material";
import config from "../config";
import { useLanguage } from "../LanguageContext";
import { authenticateWithGoogleIdToken } from "./googleAuthService";
import { useCompleteLogin } from "./useCompleteLogin";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: number;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GOOGLE_GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-google-gsi="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("GSI_SCRIPT_LOAD_ERROR")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GOOGLE_GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = "true";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("GSI_SCRIPT_LOAD_ERROR"));
    };
    document.head.appendChild(script);
  });
}

interface GoogleSignInButtonProps {
  onError: (message: string | null) => void;
  buttonText?: "signin_with" | "signup_with" | "continue_with";
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onError,
  buttonText = "continue_with",
}) => {
  const { t, language } = useLanguage();
  const completeLogin = useCompleteLogin();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleCredentialRef = useRef<(response: GoogleCredentialResponse) => void>(() => {});

  handleCredentialRef.current = (response: GoogleCredentialResponse) => {
    onError(null);
    if (!response.credential) {
      onError(t("authGoogleError"));
      return;
    }

    authenticateWithGoogleIdToken(response.credential)
      .then(completeLogin)
      .catch((err) => {
        console.error("Google login failed:", err);
        onError(t("authGoogleError"));
      });
  };

  useEffect(() => {
    if (!config.googleClientId) {
      return;
    }

    let cancelled = false;

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: config.googleClientId,
          callback: (res) => handleCredentialRef.current(res),
        });

        const buttonWidth = Math.min(
          Math.max(containerRef.current.clientWidth || 360, 200),
          400
        );
        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: buttonText,
          shape: "rectangular",
          width: buttonWidth,
          locale: language === "pl" ? "pl" : "en",
        });
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Failed to load Google Identity Services:", err);
          onError(t("authGoogleUnavailable"));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [buttonText, language]);

  if (!config.googleClientId) {
    return null;
  }

  return (
    <Box sx={{ width: "100%", maxWidth: 400, mt: 2 }}>
      <Divider sx={{ mb: 2 }}>{t("authOrDivider")}</Divider>
      <Box
        ref={containerRef}
        sx={{
          display: "flex",
          justifyContent: "center",
          minHeight: 44,
        }}
      />
      <Typography
        variant="caption"
        color="text.secondary"
        align="center"
        sx={{ display: "block", mt: 1 }}
      >
        {t("authGooglePolicyPrefix")}{" "}
        <Link
          href={
            language === "pl"
              ? "https://disc-golf.pl/polityka-prywatnosci/"
              : "https://disc-golf.pl/privacy-policy/"
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("privacy_policy_link")}
        </Link>
        .
      </Typography>
    </Box>
  );
};

export default GoogleSignInButton;
