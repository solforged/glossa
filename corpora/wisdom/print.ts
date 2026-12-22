// The spacing of the Arabic and Persian transcriptions, shared by their two readers.
import type { Work } from "../../scripts/core/types";

/** A space the transcription leaves before a stop or comma; the " ... " between hemistichs stays. */
const SPACE_BEFORE_STOP = /(?<![.\s]) +(?=[،؛؟]|\.(?!\.))/gu;

/** Closes that space in the text between the words of one side. */
export function closeStops(works: Work[], side: string): void {
  for (const work of works) {
    for (const row of work.rows) {
      for (const unit of row.sides[side] ?? []) {
        for (const line of unit.lines) {
          if (typeof line === "string") continue;
          for (let i = 0; i < line.length; i++) {
            const piece = line[i]!;
            if (typeof piece === "string") line[i] = piece.replace(SPACE_BEFORE_STOP, "");
          }
        }
      }
    }
  }
}
