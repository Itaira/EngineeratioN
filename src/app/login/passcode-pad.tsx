"use client";

import { startTransition, useActionState, useCallback, useEffect, useState } from "react";
import { UNLOCK_KEY } from "@/components/today/UnlockFlood";
import { he } from "@/i18n/he";
import { login } from "./actions";

const KEYS: { digit: string; letters: string }[] = [
  { digit: "1", letters: "" },
  { digit: "2", letters: "ABC" },
  { digit: "3", letters: "DEF" },
  { digit: "4", letters: "GHI" },
  { digit: "5", letters: "JKL" },
  { digit: "6", letters: "MNO" },
  { digit: "7", letters: "PQRS" },
  { digit: "8", letters: "TUV" },
  { digit: "9", letters: "WXYZ" },
];

// Frosted round keys, as on the iPhone lock screen. A press lights the key at once (no delay) and lets go softly.
const KEY_CLASS =
  "frost grid size-[78px] place-items-center rounded-full text-ink transition-[background-color,transform] duration-300 ease-out select-none hover:bg-white/[0.16] active:scale-[0.96] active:bg-white/40 active:duration-0 disabled:opacity-50 motion-reduce:transition-none";

/** A phone lock-screen style passcode pad: tap the digits and it submits by itself on the last one. */
export function PasscodePad({ length }: { length: number }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [digits, setDigits] = useState("");
  const [wrong, setWrong] = useState(0);

  // A new result from the server means the last attempt was wrong: clear the dots and shake.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    setDigits("");
    setWrong((n) => n + 1);
  }

  const submit = useCallback(
    (passcode: string) => {
      const data = new FormData();
      data.set("passcode", passcode);
      startTransition(() => action(data));
    },
    [action],
  );

  const press = useCallback(
    (digit: string) => {
      if (pending || digits.length >= length) return;
      const next = digits + digit;
      setDigits(next);
      if (next.length === length) {
        // Today plays the glow flood once if this code opens it (see UnlockFlood).
        try {
          sessionStorage.setItem(UNLOCK_KEY, String(Date.now()));
        } catch {
          // storage blocked: no flood, nothing else changes
        }
        submit(next);
      }
    },
    [digits, length, pending, submit],
  );

  const erase = useCallback(() => {
    if (!pending) setDigits((d) => d.slice(0, -1));
  }, [pending]);

  // A hardware keyboard works too (the Mac version).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        press(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        erase();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, erase]);

  const charging = pending || digits.length === length;
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <p className="text-[20px] font-normal">{he.login.enter}</p>

      <div className="relative">
        {/* The light the dots sit in: it breathes while waiting and swells while the code is checked. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-[240px] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ transform: `translate(-50%, -50%) scale(${charging ? 1.9 : 1})` }}
        >
          <span className="breathe block size-full rounded-full bg-[radial-gradient(closest-side,rgb(255_226_120/0.32),rgb(255_214_10/0.1)_55%,transparent)]" />
          {/* A wrong code: the light flickers red once, then settles back to gold. */}
          {wrong > 0 && <span key={wrong} className="wrong-flash absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgb(255_107_107/0.42),rgb(255_107_107/0.12)_55%,transparent)]" />}
        </span>
        <div
          key={wrong}
          role="status"
          aria-label={he.login.digits(digits.length, length)}
          dir="ltr"
          className={`relative flex gap-5 py-3 ${wrong > 0 && digits.length === 0 ? "passcode-shake" : ""}`}
        >
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              data-filled={i < digits.length}
              className="size-3.5 rounded-full border border-ink/90 transition-[background-color,box-shadow] duration-100 data-[filled=true]:bg-ink data-[filled=true]:shadow-[0_0_10px_1px_rgb(255_236_160/0.7)]"
            />
          ))}
        </div>
      </div>

      <p role="alert" className="min-h-6 text-center text-[15px] text-wrong">
        {digits.length === 0 ? state?.error : ""}
      </p>

      {/* A keypad is not mirrored: 1 2 3 run left to right on every phone, in every language. */}
      <div dir="ltr" className="grid grid-cols-3 gap-x-6 gap-y-4">
        {/* No aria-label: the name comes from the digit itself (the letters are hidden), so the name is the visible label. */}
        {KEYS.map(({ digit, letters }) => (
          <button key={digit} type="button" disabled={pending} onClick={() => press(digit)} className={KEY_CLASS}>
            <span className="flex flex-col items-center leading-none">
              <span className="text-[36px] font-light tracking-[-0.02em]">{digit}</span>
              <span aria-hidden="true" className="mt-0.5 h-3 text-[10px] font-semibold tracking-[0.22em] text-ink/85">
                {letters}
              </span>
            </span>
          </button>
        ))}
        <span aria-hidden="true" />
        <button type="button" disabled={pending} onClick={() => press("0")} className={KEY_CLASS}>
          <span className="text-[36px] leading-none font-light tracking-[-0.02em]">0</span>
        </button>
        <button
          type="button"
          disabled={pending || digits.length === 0}
          onClick={erase}
          className="grid size-[78px] place-items-center rounded-full text-[17px] text-ink transition-opacity select-none active:opacity-50 disabled:opacity-0"
        >
          {he.login.delete}
        </button>
      </div>
    </div>
  );
}
