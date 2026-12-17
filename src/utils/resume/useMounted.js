import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false while rendering on the server / hydrating, true in the browser afterwards. */
export default function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
