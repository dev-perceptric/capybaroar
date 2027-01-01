// Only for looking at the app in a browser while building it. The app itself ships on iPhone, with vault.ts.
const KEY = "session";
export const vault = {
  read: async () => localStorage.getItem(KEY),
  write: async (v: string) => localStorage.setItem(KEY, v),
  clear: async () => localStorage.removeItem(KEY),
};
