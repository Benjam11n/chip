/** No 0/O, 1/I or L, so a code can be read out across a noisy table. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 5;

export const normalizeCode = (raw: string) =>
  Array.from(raw.toUpperCase())
    .filter((c) => CODE_ALPHABET.includes(c))
    .join("")
    .slice(0, CODE_LENGTH);
