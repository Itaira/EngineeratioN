import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MorningNotification } from "./MorningNotification";

const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const CHROME = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const KEY = "BEl6-_w"; // any URL-safe base64

type Setup = { ua?: string; standalone?: boolean; permission?: NotificationPermission; request?: NotificationPermission; existing?: boolean; push?: boolean };

function browser({ ua = CHROME, standalone = false, permission = "default", request = "granted", existing = false, push = true }: Setup = {}) {
  const sub = { endpoint: "https://push.example/1", unsubscribe: vi.fn().mockResolvedValue(true), toJSON: () => ({ endpoint: "https://push.example/1", keys: { p256dh: "p", auth: "a" } }) };
  const pushManager = { getSubscription: vi.fn().mockResolvedValue(existing ? sub : null), subscribe: vi.fn().mockResolvedValue(sub) };
  vi.stubGlobal("navigator", { userAgent: ua, maxTouchPoints: 5, standalone, serviceWorker: { ready: Promise.resolve({ pushManager }) } });
  vi.stubGlobal("matchMedia", () => ({ matches: standalone }));
  if (push) vi.stubGlobal("PushManager", class {});
  else vi.stubGlobal("PushManager", undefined);
  const Notification = Object.assign(vi.fn(), { permission, requestPermission: vi.fn().mockResolvedValue(request) });
  vi.stubGlobal("Notification", Notification);
  // `"PushManager" in window` checks the property, so mirror the stubs on window.
  if (!push) delete (window as unknown as Record<string, unknown>).PushManager;
  return { sub, pushManager, Notification };
}

function view(vapidPublicKey: string | null = KEY) {
  const onSubscribe = vi.fn().mockResolvedValue(undefined);
  const onUnsubscribe = vi.fn().mockResolvedValue(undefined);
  render(<MorningNotification vapidPublicKey={vapidPublicKey} onSubscribe={onSubscribe} onUnsubscribe={onUnsubscribe} />);
  return { onSubscribe, onUnsubscribe, user: userEvent.setup() };
}

const region = () => screen.getByRole("region", { name: "Morning notification" });

afterEach(() => {
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).PushManager;
});

describe("MorningNotification", () => {
  it("explains itself in a line and says Off when not subscribed", async () => {
    browser();
    view();
    expect(await screen.findByText("Off")).toBeInTheDocument();
    expect(region()).toHaveTextContent(/each morning/i);
  });

  it("says it is not configured when there is no VAPID public key", async () => {
    browser();
    view(null);
    expect(await screen.findByText(/not configured yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("on iOS Safari outside standalone mode, says to add the app to the home screen first", async () => {
    browser({ ua: IPHONE_SAFARI, push: false });
    view();
    expect(await screen.findByText(/add (the app|engineeration) to your home screen first/i)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("says not supported when the browser has no push", async () => {
    browser({ push: false });
    view();
    expect(await screen.findByText(/not supported in this browser/i)).toBeInTheDocument();
  });

  it("says blocked when the permission is denied", async () => {
    browser({ permission: "denied" });
    view();
    expect(await screen.findByText(/blocked in browser settings/i)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("turning on asks permission, subscribes with the key and saves the subscription", async () => {
    const { pushManager, Notification } = browser();
    const { onSubscribe, user } = view();
    await user.click(await screen.findByRole("switch", { name: /morning notification/i }));
    await waitFor(() => expect(onSubscribe).toHaveBeenCalledWith({ endpoint: "https://push.example/1", keys: { p256dh: "p", auth: "a" } }));
    expect(Notification.requestPermission).toHaveBeenCalled();
    const arg = pushManager.subscribe.mock.calls[0][0];
    expect(arg.userVisibleOnly).toBe(true);
    expect(arg.applicationServerKey).toBeInstanceOf(Uint8Array);
    expect(await screen.findByText("On")).toBeInTheDocument();
  });

  it("stays off and subscribes nothing when permission is refused", async () => {
    const { pushManager } = browser({ request: "denied" });
    const { onSubscribe, user } = view();
    await user.click(await screen.findByRole("switch"));
    expect(await screen.findByText(/blocked in browser settings/i)).toBeInTheDocument();
    expect(pushManager.subscribe).not.toHaveBeenCalled();
    expect(onSubscribe).not.toHaveBeenCalled();
  });

  it("unsubscribes the browser and removes the saved endpoint when turned off", async () => {
    const { sub } = browser({ permission: "granted", existing: true });
    const { onUnsubscribe, user } = view();
    expect(await screen.findByText("On")).toBeInTheDocument();
    await user.click(screen.getByRole("switch"));
    await waitFor(() => expect(onUnsubscribe).toHaveBeenCalledWith("https://push.example/1"));
    expect(sub.unsubscribe).toHaveBeenCalled();
    expect(await screen.findByText("Off")).toBeInTheDocument();
  });

  it("undoes the browser subscription and shows an error when saving fails", async () => {
    const { sub } = browser();
    const { onSubscribe, user } = view();
    onSubscribe.mockRejectedValue(new Error("nope"));
    await user.click(await screen.findByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't turn on/i);
    expect(sub.unsubscribe).toHaveBeenCalled();
    expect(screen.getByText("Off")).toBeInTheDocument();
  });

  it("removes an existing browser subscription before subscribing, so a changed key cannot leave it stuck", async () => {
    const { pushManager } = browser({ permission: "default", existing: true });
    const old = { endpoint: "https://push.example/old", unsubscribe: vi.fn(async () => true) };
    const fresh = { endpoint: "https://push.example/new", unsubscribe: vi.fn(), toJSON: () => ({ endpoint: "https://push.example/new", keys: { p256dh: "p2", auth: "a2" } }) };
    pushManager.getSubscription.mockResolvedValue(old);
    // A browser refuses a second subscription with another key while the old one is active.
    pushManager.subscribe.mockImplementation(async () => {
      if (old.unsubscribe.mock.calls.length === 0) throw new DOMException("subscribed with another key", "InvalidStateError");
      return fresh;
    });
    const { onSubscribe, onUnsubscribe, user } = view();
    expect(await screen.findByText("Off")).toBeInTheDocument();
    await user.click(screen.getByRole("switch"));
    await waitFor(() => expect(onSubscribe).toHaveBeenCalledWith({ endpoint: "https://push.example/new", keys: { p256dh: "p2", auth: "a2" } }));
    expect(old.unsubscribe).toHaveBeenCalled();
    expect(onUnsubscribe).toHaveBeenCalledWith("https://push.example/old");
    expect(await screen.findByText("On")).toBeInTheDocument();
  });
});
