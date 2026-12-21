import { useContext } from "react";
import { matchPath, parsePath, useLocation, useNavigate } from "react-router-dom";
import { EventService } from "../services/EventService";
import { AuthContext } from "./AuthContext";

export interface FavoriteLoginIntent {
  favoriteEventId: string;
  returnTo: string;
}

interface FavoriteLoginResult {
  favoriteEventId: string;
  favoriteOutcome: "added" | "failed";
}

export function readFavoriteLoginResult(state: unknown): FavoriteLoginResult | null {
  if (state && typeof state === "object" &&
    "favoriteEventId" in state && typeof state.favoriteEventId === "string" &&
    "favoriteOutcome" in state && (state.favoriteOutcome === "added" || state.favoriteOutcome === "failed")) {
    return { favoriteEventId: state.favoriteEventId, favoriteOutcome: state.favoriteOutcome };
  }
  return null;
}

export async function resolveFavoriteLogin(state: unknown): Promise<{
  returnTo: string;
  result: FavoriteLoginResult;
} | null> {
  if (!state || typeof state !== "object" || !("favoriteEventId" in state)) {
    return null;
  }
  if (typeof state.favoriteEventId !== "string" || !state.favoriteEventId ||
    !("returnTo" in state) || typeof state.returnTo !== "string") {
    console.warn("Invalid favorite login intent");
    return null;
  }

  const { pathname } = parsePath(state.returnTo);
  if (pathname !== "/" && matchPath("/events/:id", pathname ?? "")?.params.id !== state.favoriteEventId) {
    console.warn("Invalid return path for favorite login");
    return null;
  }

  const { favoriteEventId, returnTo } = state;
  try {
    await EventService.setFavorite(favoriteEventId, true);
    return { returnTo, result: { favoriteEventId, favoriteOutcome: "added" } };
  } catch (error) {
    console.error("Could not add favorite after login:", error);
    return { returnTo, result: { favoriteEventId, favoriteOutcome: "failed" } };
  }
}

export function useCompleteLogin() {
  const { login } = useContext(AuthContext);
  const { state } = useLocation();
  const navigate = useNavigate();

  return async () => {
    const favoriteLogin = await resolveFavoriteLogin(state);
    login();
    if (favoriteLogin) {
      navigate(favoriteLogin.returnTo, { replace: true, state: favoriteLogin.result });
    } else {
      navigate("/");
    }
  };
}
