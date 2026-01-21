import { FirebaseError } from "firebase/app";

export interface AppError {
  code: string;
  message: string;
  originalError?: unknown;
}

/**
 * Map Firebase Auth error codes to user-friendly messages
 */
const authErrorMessages: Record<string, string> = {
  "auth/email-already-in-use": "This email is already registered. Try signing in instead.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/operation-not-allowed": "This sign-in method is not enabled.",
  "auth/weak-password": "Password should be at least 6 characters.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "No account found with this email.",
  "auth/wrong-password": "Incorrect password. Please try again.",
  "auth/invalid-credential": "Invalid email or password.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Network error. Please check your connection.",
  "auth/popup-closed-by-user": "Sign-in was cancelled.",
  "auth/cancelled-popup-request": "Sign-in was cancelled.",
  "auth/account-exists-with-different-credential":
    "An account already exists with this email using a different sign-in method.",
};

/**
 * Map Firestore error codes to user-friendly messages
 */
const firestoreErrorMessages: Record<string, string> = {
  "permission-denied": "You don't have permission to perform this action.",
  "not-found": "The requested data was not found.",
  unavailable: "Service temporarily unavailable. Please try again.",
  "deadline-exceeded": "Request timed out. Please try again.",
  "resource-exhausted": "Too many requests. Please try again later.",
  cancelled: "Operation was cancelled.",
  "already-exists": "This item already exists.",
  "failed-precondition": "Operation failed. Please refresh and try again.",
};

/**
 * Handle Firebase errors and return user-friendly messages
 */
export const handleFirebaseError = (error: unknown): AppError => {
  if (error instanceof FirebaseError) {
    // Check for auth errors
    if (error.code.startsWith("auth/")) {
      return {
        code: error.code,
        message: authErrorMessages[error.code] || "Authentication failed. Please try again.",
        originalError: error,
      };
    }

    // Check for Firestore errors
    const firestoreCode = error.code.replace("firestore/", "");
    if (firestoreErrorMessages[firestoreCode]) {
      return {
        code: error.code,
        message: firestoreErrorMessages[firestoreCode],
        originalError: error,
      };
    }

    // Generic Firebase error
    return {
      code: error.code,
      message: error.message || "An error occurred. Please try again.",
      originalError: error,
    };
  }

  // Generic error
  if (error instanceof Error) {
    return {
      code: "unknown",
      message: error.message || "An unexpected error occurred.",
      originalError: error,
    };
  }

  return {
    code: "unknown",
    message: "An unexpected error occurred.",
    originalError: error,
  };
};

/**
 * Log error for debugging (in dev) or send to error tracking (in prod)
 */
export const logError = (error: AppError, context?: string): void => {
  if (__DEV__) {
    console.error(`[Error${context ? ` - ${context}` : ""}]:`, error);
  } else {
    // In production, you would send this to an error tracking service
    // like Sentry, Bugsnag, etc.
    console.error(error.code, error.message);
  }
};
