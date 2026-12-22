"use client";
import { useSyncExternalStore } from "react";
/** Only tells the interface which button to show. Every private page and action checks the real session on the server. */
export const useSignedIn = () =>
  useSyncExternalStore(
    () => () => {},
    () => /sb-[^=]*-auth-token/.test(document.cookie),
    () => false,
  );
