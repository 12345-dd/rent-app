/** "  Mayur   Patil " -> "Mayur Patil": trims and collapses repeated spaces. */
export function collapseSpaces(text) {
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * "  Ground  FLOOR " -> "ground floor": the key used to compare names, so the
 * same name typed with different spaces or capitals counts as a duplicate.
 */
export function toMatchKey(text) {
  return collapseSpaces(text).toLowerCase();
}
