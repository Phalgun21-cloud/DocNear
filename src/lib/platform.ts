/** Modifier key label for keyboard shortcuts ("⌘" on Apple devices, "Ctrl" elsewhere). */
export function modKey(): string {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
}
