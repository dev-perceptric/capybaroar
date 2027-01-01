import * as SecureStore from "expo-secure-store";

// The sign-in lives in the iPhone's Keychain, on this phone only.
const KEY = "session";
const here = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
export const vault = {
  read: () => SecureStore.getItemAsync(KEY, here),
  write: (v: string) => SecureStore.setItemAsync(KEY, v, here),
  clear: () => SecureStore.deleteItemAsync(KEY, here),
};
