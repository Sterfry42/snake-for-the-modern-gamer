/**
 * Reel direction from held left/right inputs (keyboard, stick, or deck).
 * Zero when neither or both are held: two held axes is ambiguous, not a
 * re-assertion of the last press.
 */
export function pullDirectionFromHeld(leftHeld: boolean, rightHeld: boolean): -1 | 0 | 1 {
  if (leftHeld === rightHeld) return 0;
  return rightHeld ? 1 : -1;
}
