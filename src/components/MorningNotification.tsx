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
    <Panel id="settings-morning" title="Morning notification" accent="var(--color-spark)">
      <p className="max-w-[40ch] text-[15px] leading-snug text-mute">A notification each morning when your drop is ready.</p>
      {state !== "loading" && (
        <div className="mt-4 flex min-h-11 items-center justify-between gap-4">
          <span role="status" className={`text-[15px] leading-snug ${state === "on" ? "text-[var(--accent)]" : canToggle ? "text-ink" : "text-mute"}`}>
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
              className="press relative grid h-11 w-[64px] shrink-0 place-items-center rounded-full disabled:opacity-60"
            >
              {/* A luminous switch: the rail lights up and the knob throws the section's light. */}
              <span aria-hidden="true" className={`absolute inset-x-1 top-1/2 h-8 -translate-y-1/2 rounded-full transition-colors duration-300 motion-reduce:transition-none ${state === "on" ? "bg-[color-mix(in_oklab,var(--accent)_38%,black)] shadow-[0_0_18px_-4px_var(--accent)]" : "bg-white/[0.14]"}`} />
              <span
                aria-hidden="true"
                className={`absolute top-1/2 left-2 size-6 -translate-y-1/2 rounded-full bg-white transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${state === "on" ? "translate-x-6 shadow-[0_0_12px_2px_var(--accent)]" : ""}`}
              />
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[14px] text-wrong">
          {error}
        </p>
      )}
    </Panel>
  );
}
