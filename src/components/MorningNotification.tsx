"use client";

import { useEffect, useState } from "react";
import type { PushSub } from "@/lib/push/service";
import { isIosSafari, isStandalone, urlBase64ToUint8Array } from "@/lib/pwa/client";
import { Panel } from "./Panel";

type State = "loading" | "unconfigured" | "ios-install" | "unsupported" | "blocked" | "off" | "on";

type Props = {
  /** The server's VAPID public key, passed as a prop (not a NEXT_PUBLIC_ variable); null when unset. */
  vapidPublicKey: string | null;
  onSubscribe: (sub: PushSub) => Promise<void>;
  onUnsubscribe: (endpoint: string) => Promise<void>;
};

const NOTES: Partial<Record<State, string>> = {
  unconfigured: "Notifications are not configured yet.",
  "ios-install": "On iPhone, add the app to your Home Screen first (Share, then Add to Home Screen), then open it from there to turn this on.",
  unsupported: "Not supported in this browser.",
  blocked: "Blocked in browser settings. Allow notifications for this app there, then come back.",
};

/** Works out what this browser can do and, if it can, whether this device is already subscribed. */
async function detect(vapidPublicKey: string | null): Promise<State> {
  if (!vapidPublicKey) return "unconfigured";
  if (isIosSafari(navigator.userAgent, navigator.maxTouchPoints) && !isStandalone()) return "ios-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    return sub && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

/** Settings: the morning notification. One switch; it asks permission, subscribes and saves the subscription (or undoes it). */
export function MorningNotification({ vapidPublicKey, onSubscribe, onUnsubscribe }: Props) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void detect(vapidPublicKey).then((s) => live && setState(s));
    return () => {
      live = false;
    };
  }, [vapidPublicKey]);

  async function turnOn() {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
    const reg = await navigator.serviceWorker.ready;
    // A subscription left from before (for example under an older VAPID key) would make subscribe()
    // fail every time, so remove it first, in the browser and (best effort) on the server.
    const stale = await reg.pushManager.getSubscription();
    if (stale) {
      await stale.unsubscribe().catch(() => false);
      await onUnsubscribe(stale.endpoint).catch(() => {});
    }
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!) });
    try {
      const { endpoint, keys } = sub.toJSON() as { endpoint: string; keys: PushSub["keys"] };
      await onSubscribe({ endpoint, keys });
    } catch (e) {
      await sub.unsubscribe().catch(() => {}); // do not leave a browser subscription the server never heard of
      throw e;
    }
    setState("on");
  }

  async function turnOff() {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await onUnsubscribe(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
  }

  async function toggle() {
    if (busy) return;
    const turningOn = state !== "on";
    setBusy(true);
    setError(null);
    try {
      await (turningOn ? turnOn() : turnOff());
    } catch {
      setError(turningOn ? "Couldn't turn on notifications. Try again." : "Couldn't turn off notifications. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const canToggle = state === "on" || state === "off";
  return (
    <Panel id="settings-morning" title="Morning notification" emoji="🔔" accent="var(--color-signal)">
      <p className="text-sm text-ink/60">A notification each morning when your drop is ready.</p>
      {state !== "loading" && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <span role="status" className={`text-sm font-bold ${state === "on" ? "accent-text" : "text-ink/70"}`}>
            {canToggle ? (state === "on" ? "On" : "Off") : NOTES[state]}
          </span>
          {canToggle && (
            <button
              type="button"
              role="switch"
              aria-checked={state === "on"}
              aria-label="Morning notification"
              disabled={busy}
              onClick={toggle}
              className={`press relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${state === "on" ? "accent-solid" : "bg-white/15"}`}
            >
              <span aria-hidden="true" className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${state === "on" ? "translate-x-6" : ""}`} />
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-[var(--color-wrong)]">
          {error}
        </p>
      )}
    </Panel>
  );
}
