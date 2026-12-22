// English labels for the annotation's UD morphology: the Sanskrit reader's, with Pali's names for the past tenses.
import type { MorphLabel } from "../../src/lang/types";
import { describeMorph as describe } from "../san/morph";

export function describeMorph(morph: string): MorphLabel {
  const label = describe(morph);
  // The finite past is the aorist; the few perfects carry an aspect.
  const perfect = label.props.includes("perfective");
  return {
    ...label,
    form: label.form.replace("past indicative", perfect ? "perfect" : "aorist"),
    props: perfect ? label.props.filter((prop) => prop !== "perfective") : label.props,
  };
}
