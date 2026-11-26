"use client";

import { startTransition, useActionState, useCallback, useEffect, useState } from "react";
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

const KEY_CLASS =
  "grid size-[76px] place-items-center rounded-full bg-white/10 text-ink backdrop-blur-sm transition-colors duration-150 select-none active:bg-white/35 active:duration-0 disabled:opacity-50";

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
      if (next.length === length) submit(next);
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

  return (
    <div className="flex w-full flex-col items-center gap-7">
      <p className="font-display text-xl font-medium">Enter Passcode</p>

      <div
        key={wrong}
        role="status"
        aria-label={`${digits.length} of ${length} digits entered`}
        className={`flex gap-5 ${wrong > 0 && digits.length === 0 ? "passcode-shake" : ""}`}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            data-filled={i < digits.length}
            className="size-3.5 rounded-full border border-ink/80 transition-colors duration-100 data-[filled=true]:bg-ink"
          />
        ))}
      </div>

      <p role="alert" className="min-h-6 text-center text-base text-red-300">
        {digits.length === 0 ? state?.error : ""}
      </p>

      <div className="grid grid-cols-3 gap-x-6 gap-y-4">
        {KEYS.map(({ digit, letters }) => (
          <button key={digit} type="button" aria-label={digit} disabled={pending} onClick={() => press(digit)} className={KEY_CLASS}>
            <span className="flex flex-col items-center leading-none">
              <span className="text-[32px] font-light">{digit}</span>
              <span aria-hidden="true" className="mt-0.5 h-3 text-[10px] font-semibold tracking-[0.2em] text-ink/80">
                {letters}
              </span>
            </span>
          </button>
        ))}
        <span aria-hidden="true" />
        <button type="button" aria-label="0" disabled={pending} onClick={() => press("0")} className={KEY_CLASS}>
          <span className="text-[32px] font-light leading-none">0</span>
        </button>
        <button
          type="button"
          disabled={pending || digits.length === 0}
          onClick={erase}
          className="grid size-[76px] place-items-center rounded-full text-base text-ink transition-opacity select-none active:opacity-50 disabled:opacity-0"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
