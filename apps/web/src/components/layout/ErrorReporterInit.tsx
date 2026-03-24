"use client";

import { useEffect } from "react";
import { initErrorReporter } from "@/lib/error-reporter";

/**
 * Initializes the global error reporter on mount.
 * Drop once in the root layout — captures all uncaught errors.
 */
export default function ErrorReporterInit() {
  useEffect(() => {
    initErrorReporter();
  }, []);

  return null;
}
