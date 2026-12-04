/** Human-friendly text for Firebase errors. */
export function friendlyError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  const map: Record<string, string> = {
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "Wrong email or password.",
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and try again.",
    "auth/popup-closed-by-user": "Sign-in was cancelled.",
    "auth/cancelled-popup-request": "Sign-in was cancelled.",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
    "auth/network-request-failed": "Network problem. Check your connection.",
    "permission-denied": "You don't have permission to do that.",
    "functions/permission-denied": "You don't have permission to do that.",
    unavailable: "The service is unavailable right now. Please try again.",
  };
  if (map[code]) return map[code];
  // Callable functions send our own readable messages.
  if (code.startsWith("functions/") && err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}
