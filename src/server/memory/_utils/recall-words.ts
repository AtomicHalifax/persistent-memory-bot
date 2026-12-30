import "server-only";

// Words too common to find anything by.
const commonWords = new Set(
  `the and for are was were you your yours our ours they them their this that these those with from have has had not
  but can could would should will shall did does done what when where which who whom whose why how about into than
  then there here just also only very some any all please tell know remember recall said say told mention mentioned
  earlier before last again ever something anything thing things give show find get got let make need want like`.split(
    /\s+/u,
  ),
);

const maxWords = 12;

/** The words worth searching a chat for: lowercased, without common English words. */
export const recallWords = (text: string) =>
  [
    ...new Set(
      (text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter(
        (word) =>
          !commonWords.has(word) && (word.length > 2 || /^\d+$/u.test(word)),
      ),
    ),
  ].slice(0, maxWords);
