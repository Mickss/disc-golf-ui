import React, { useEffect, useRef } from "react";
import { IconButton, SvgIcon } from "@mui/material";
import { useLanguage } from "../LanguageContext";

interface FavoriteButtonProps {
  isLoggedIn: boolean;
  isFavorite: boolean;
  disabled: boolean;
  reveal: boolean;
  onClick: () => void;
}

export default function FavoriteButton({ isLoggedIn, isFavorite, disabled, reveal, onClick }: FavoriteButtonProps) {
  const { t } = useLanguage();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const label = t(!isLoggedIn ? "favoriteSignIn" : isFavorite ? "favoriteRemove" : "favoriteAdd");

  useEffect(() => {
    if (reveal) buttonRef.current?.scrollIntoView({ block: "nearest" });
  }, [reveal]);

  return (
    <IconButton
      ref={buttonRef}
      aria-label={label}
      aria-pressed={isLoggedIn ? isFavorite : undefined}
      title={label}
      disabled={disabled}
      onClick={onClick}
      sx={{ flexShrink: 0, color: isFavorite ? "warning.dark" : "text.secondary" }}
    >
      <SvgIcon>
        <path d={isFavorite
          ? "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
          : "M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28z"} />
      </SvgIcon>
    </IconButton>
  );
}
