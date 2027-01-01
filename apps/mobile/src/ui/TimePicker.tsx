import DateTimePicker from "@react-native-community/datetimepicker";
import { useColorScheme } from "react-native";
import { useColors } from "./theme";

/** The iPhone's own date and time wheel, in the workspace's time zone. */
export function TimePicker({ value, tz, onChange }: { value: Date; tz: string; onChange: (d: Date) => void }) {
  const c = useColors();
  return <DateTimePicker value={value} mode="datetime" display="inline" minimumDate={new Date()} timeZoneName={tz} accentColor={c.mark} themeVariant={useColorScheme() === "dark" ? "dark" : "light"} onValueChange={(_e, d) => onChange(d)} />;
}
