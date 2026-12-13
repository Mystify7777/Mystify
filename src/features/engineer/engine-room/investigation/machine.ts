import type { Investigation } from "./types";

export const INVESTIGATION_SCHEMA = "mystify.investigation/1";

/**
 * The whole investigation as plain data: every step, evidence link, scenario
 * frame, run and limit, whether or not the page is showing it. The page embeds
 * this next to the walkthrough so a program can read what a person has to
 * click through.
 */
export const investigationRecord = (investigation: Investigation) => ({
  schema: INVESTIGATION_SCHEMA,
  ...investigation,
});

/** Safe inside a script element: `<` can never close the tag. */
export const jsonForScript = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");
