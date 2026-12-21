import { useContext, useEffect, useRef, useState } from "react";
import { createPath, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../auth/AuthContext";
import { readFavoriteLoginResult, type FavoriteLoginIntent } from "../auth/useCompleteLogin";
import { useLanguage } from "../LanguageContext";
import { EventService } from "../services/EventService";
import { SnackbarState } from "./SnackbarState";

export function useEventFavorites(setSnackbar: (snackbar: SnackbarState) => void) {
  const { isLoggedIn } = useContext(AuthContext);
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [favoriteIds, setFavoriteIds] = useState<Set<string> | null>(null);
  const [pendingIds, setPendingIds] = useState(new Set<string>());
  const [resumedFavoriteId] = useState(() => {
    const result = readFavoriteLoginResult(location.state);
    return result?.favoriteOutcome === "added" ? result.favoriteEventId : undefined;
  });
  const shownResult = useRef(false);

  useEffect(() => {
    if (!isLoggedIn) {
      setFavoriteIds(null);
      return;
    }
    const controller = new AbortController();
    EventService.getFavoriteEvents(controller.signal)
      .then(events => {
        if (!controller.signal.aborted) {
          setFavoriteIds(new Set(events.map(event => String(event.id))));
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          console.error("Error fetching favorites:", error);
        }
      });
    return () => controller.abort();
  }, [isLoggedIn]);

  useEffect(() => {
    const result = readFavoriteLoginResult(location.state);
    if (!isLoggedIn || !result || shownResult.current) return;

    shownResult.current = true;
    const added = result.favoriteOutcome === "added";
    setSnackbar({
      open: true,
      message: t(added ? "msgAddFavSuccess" : "msgAddFavFail"),
      severity: added ? "success" : "error",
    });
    navigate(createPath(location), { replace: true, state: null });
  }, [isLoggedIn, location, navigate, setSnackbar, t]);

  const toggleFavorite = async (eventId: string) => {
    if (!isLoggedIn) {
      const state: FavoriteLoginIntent = { favoriteEventId: eventId, returnTo: createPath(location) };
      navigate("/sign-in", { state });
      return;
    }
    if (!favoriteIds || pendingIds.has(eventId)) return;

    const shouldAdd = !favoriteIds.has(eventId);
    setPendingIds(current => new Set(current).add(eventId));
    try {
      await EventService.setFavorite(eventId, shouldAdd);
      setFavoriteIds(current => {
        if (!current) return current;
        const next = new Set(current);
        if (shouldAdd) next.add(eventId);
        else next.delete(eventId);
        return next;
      });
    } catch (error) {
      console.error("Error toggling favorite:", error);
      setSnackbar({
        open: true,
        message: t(shouldAdd ? "msgAddFavFail" : "msgRemoveFavFail"),
        severity: "error",
      });
    } finally {
      setPendingIds(current => {
        const next = new Set(current);
        next.delete(eventId);
        return next;
      });
    }
  };

  return (eventId: string) => ({
    isLoggedIn,
    isFavorite: isLoggedIn && (favoriteIds?.has(eventId) ?? resumedFavoriteId === eventId),
    disabled: isLoggedIn && (!favoriteIds || pendingIds.has(eventId)),
    reveal: isLoggedIn && resumedFavoriteId === eventId,
    onClick: () => toggleFavorite(eventId),
  });
}
