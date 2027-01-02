/**
 * Whether Postgres can hold every text in a value. It refuses a zero byte, and half of a character that is stored in
 * two (an emoji cut in the middle); caught here, that is a bad request and not a failure on our side.
 */
export const isStorable = (value: unknown): boolean => {
  if (typeof value === "string")
    return !value.includes("\u0000") && !/\p{Surrogate}/u.test(value);
  if (typeof value !== "object" || value === null) return true;
  return Object.values(value).every(isStorable);
};
