import { expect, it } from "vitest";
import { isStorable } from "~/server/_utils/is-storable";

it.each([
  "plain",
  "👩‍👩‍👧 שלום",
  String.raw`the letters \u0000`,
  null,
  undefined,
  7,
  { list: [{ text: "fine" }] },
])("keeps %j", (value) => {
  expect(isStorable(value)).toBe(true);
});

it.each(["a\u0000b", "half \ud83d", { list: [{ text: "\udc00" }] }])(
  "refuses %j",
  (value) => {
    expect(isStorable(value)).toBe(false);
  },
);
