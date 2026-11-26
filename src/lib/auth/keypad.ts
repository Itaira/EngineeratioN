/**
 * The login screen shows a phone-style number pad when the passcode is 4 to 8 digits, and a
 * plain text field otherwise. The pad has to know how many digits to wait for before it
 * submits, so the length (never the passcode) is sent to the login page.
 */
export function keypadLength(passcode: string | undefined): number | null {
  if (!passcode || !/^\d{4,8}$/.test(passcode)) return null;
  return passcode.length;
}
