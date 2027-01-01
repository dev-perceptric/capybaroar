// New screens for the iPhone app, sent by our own server (docs.expo.dev/technical-specs/expo-updates-1). Every deploy
// packs the app's newest code into public/phone-update (ops/phone-update.mjs). A phone asks here as it opens and gets
// it when it's newer than its own. Code that needs other built-in parts has another `runtimeVersion`, and phones
// without those parts are told there's nothing new.
// Kept free of Next and the `@/` paths, so the simulator check (ops/phone-update-check.mjs) runs the same code.

export type Packed = {
  id: string;
  createdAt: string;
  runtimeVersion: string;
  launchAsset: PackedFile;
  assets: PackedFile[];
  /** app.json as the app reads it. */
  app: Record<string, unknown>;
};
type PackedFile = { file: string; hash: string; key: string; contentType: string; fileExtension?: string };

const SAYS = { "expo-protocol-version": "1", "expo-sfv-version": "0", "cache-control": "private, max-age=0" };

/** What a phone is told: the newest code, or 204 when there's nothing for it. */
export function updateFor(headers: Headers, packed: Packed | null, base: string): { status: number; headers: Record<string, string>; body: string | null } {
  const nothing = { status: 204, headers: SAYS, body: null };
  if (headers.get("expo-protocol-version") !== "1" || headers.get("expo-platform") !== "ios") return { status: 400, headers: { ...SAYS, "content-type": "application/json" }, body: JSON.stringify({ error: "Only for the iPhone app" }) };
  if (!packed || headers.get("expo-runtime-version") !== packed.runtimeVersion) return nothing;
  if (headers.get("expo-current-update-id")?.toLowerCase() === packed.id) return nothing;
  const at = ({ file, ...a }: PackedFile) => ({ ...a, url: `${base}/phone-update/${file}` });
  const { id, createdAt, runtimeVersion } = packed;
  return {
    status: 200,
    headers: { ...SAYS, "content-type": "application/expo+json" },
    body: JSON.stringify({ id, createdAt, runtimeVersion, launchAsset: at(packed.launchAsset), assets: packed.assets.map(at), metadata: {}, extra: { expoClient: packed.app } }),
  };
}
