import { createElement } from "react";

/** Only for looking at the app in a browser: the browser's own field, in the browser's time zone. */
export function TimePicker({ value, onChange }: { value: Date; tz: string; onChange: (d: Date) => void }) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return createElement("input", { type: "datetime-local", "aria-label": "Date and time", value: local, style: { fontSize: 17, padding: 10 }, onChange: (e: { target: { value: string } }) => e.target.value && onChange(new Date(e.target.value)) });
}
