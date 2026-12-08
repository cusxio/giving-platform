export interface Names {
  first: string
  last: string
}

/**
 * A draft of the donor's name against the saved one. Spaces at either end never count, so a
 * trailing space alone opens no save bar, and a name of spaces is empty.
 */
export function draftOf(saved: Names, draft: Names) {
  const next = { first: draft.first.trim(), last: draft.last.trim() }
  return {
    changed: next.first !== saved.first || next.last !== saved.last,
    complete: next.first !== '' && next.last !== '',
    next,
  }
}
