// Storage sizes. Pure, so the browser and the tests use the same numbers.
export const GB = 1024 ** 3;

export const room = (used: number, adding: number, max: number) => used + adding <= max;

/** "1.2 GB", "340 MB". */
export const sizeText = (bytes: number) => (bytes >= GB ? `${(Math.floor((bytes / GB) * 10) / 10).toLocaleString("en-US")} GB` : `${Math.ceil(bytes / 1024 ** 2).toLocaleString("en-US")} MB`);
