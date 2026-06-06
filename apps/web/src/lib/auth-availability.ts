export const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim() ?? "";

export const isPrivyEnabled = privyAppId.length > 0 && privyAppId !== "missing";
