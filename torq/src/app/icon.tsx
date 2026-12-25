import { appIcon } from "@/lib/app-icon";

/** Browser tab icon (favicon): the UnQuyt "U." mark. */
export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return appIcon(48);
}
