/** Our server. EXPO_PUBLIC_APP_URL points a test build at another one. */
export const APP_URL = (process.env.EXPO_PUBLIC_APP_URL ?? "https://app.capybaroar.com").replace(/\/+$/, "");
export const CLIENT_ID = "cbc_capybaroar_iphone";
/** Where sign-in ends. The sign-in window hands it only to this app, and the code in it is no use without our PKCE key.
 *  An https address needs the iPhone to have checked our site first, and when it hasn't, the window never opens. */
export const REDIRECT = "capybaroar://signed-in";
/** Where connecting an account ends (src/lib/oauthState.ts on the server). */
export const CONNECTED = "capybaroar://connected";
