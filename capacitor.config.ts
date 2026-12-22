import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "de.jankirschke.rollspot",
  appName: "Surfskate",
  webDir: "out",
  ios: { contentInset: "never", backgroundColor: "#E6E7E5", preferredContentMode: "mobile" },
};
export default config;
