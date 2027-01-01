export async function put(uri: string, url: string, type: string, onProgress: (n: number) => void): Promise<boolean> {
  const r = await fetch(url, { method: "PUT", headers: { "content-type": type }, body: await (await fetch(uri)).blob() });
  onProgress(1);
  return r.ok;
}
export const sizeOf = (_uri: string) => 0;
