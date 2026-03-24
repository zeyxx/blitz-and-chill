"use client";

import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "danger" | "ghost" | "accent";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Compact size (px-3 py-1.5 text-sm) vs default (py-2.5 px-4 text-sm) */
  size?: "sm" | "md";
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-success hover:bg-success-hover text-white",
  danger:
    "bg-danger-muted hover:bg-danger/20 text-danger",
  ghost:
    "bg-card hover:opacity-80 text-muted border border-card-border",
  accent:
    "bg-accent/10 hover:bg-accent/20 text-accent border border-accent/30",
};

const SIZE_CLASSES = {
  sm: "px-3 py-1.5 text-sm",
  md: "py-2.5 px-4 text-sm",
};

/**
 * Shared button primitive. All buttons in the app should use this.
 */
export default function Button({
  variant = "ghost",
  size = "md",
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`rounded-lg font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
