/** Our server. EXPO_PUBLIC_APP_URL points a test build at another one. */
export const APP_URL = (process.env.EXPO_PUBLIC_APP_URL ?? "https://app.capybaroar.com").replace(/\/+$/, "");
export const CLIENT_ID = "cbc_capybaroar_iphone";
/** Where sign-in ends. iPhones hand this address back to the app (apple-app-site-association). */
export const REDIRECT = "https://app.capybaroar.com/app/signed-in";
