const TOKEN_KEY = "chip.device";
const NAME_KEY = "chip.name";

let cachedToken: string | undefined;

/** randomUUID needs HTTPS, but local play happens over http://192.168.x.x. */
export function randomId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  return Array.from(b, (n) => n.toString(16).padStart(2, "0"))
    .join("")
    .replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

/** This phone's secret. It is what proves a seat is yours, so it is never shown or shared. */
export function deviceToken(): string {
  if (cachedToken) return cachedToken;
  try {
    cachedToken = localStorage.getItem(TOKEN_KEY) ?? randomId();
    localStorage.setItem(TOKEN_KEY, cachedToken);
  } catch {
    // Storage is blocked: the seat lasts until this tab closes.
    cachedToken ??= randomId();
  }
  return cachedToken;
}

/** The name last used on this phone, or an empty string. */
export function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    // Storage is blocked: they type it again next time.
  }
}
