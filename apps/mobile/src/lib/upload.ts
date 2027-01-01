import { File } from "expo-file-system";

/** Send the file to storage, with progress from 0 to 1. */
export async function put(uri: string, url: string, type: string, onProgress: (n: number) => void): Promise<boolean> {
  const r = await new File(uri).upload(url, { httpMethod: "PUT", headers: { "content-type": type }, onProgress: ({ bytesSent, totalBytes }) => totalBytes > 0 && onProgress(bytesSent / totalBytes) });
  return r.status >= 200 && r.status < 300;
}
export const sizeOf = (uri: string) => new File(uri).size ?? 0;
