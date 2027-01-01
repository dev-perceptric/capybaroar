// Browsers don't get our alerts; this only lets the app be looked at in one.
export const alertState = async (): Promise<"on" | "ask" | "off"> => "ask";
export const syncAlerts = async () => {};
export const turnOnAlerts = async (): Promise<"on" | "ask" | "off"> => "on";
export const onAlertTap = (_open: (data: unknown) => void) => () => {};
