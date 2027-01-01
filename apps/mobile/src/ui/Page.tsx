import { WebView } from "react-native-webview";

/** Our own page with a drawing on it. It has no network and can't go anywhere. */
export function Page({ html, onReady }: { html: string; onReady: () => void }) {
  return <WebView source={{ html }} originWhitelist={["about:blank"]} onShouldStartLoadWithRequest={(r) => r.url === "about:blank"} onMessage={onReady} scrollEnabled={false} bounces={false} showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} style={{ flex: 1, backgroundColor: "transparent" }} />;
}
