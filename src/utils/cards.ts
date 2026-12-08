/** "Sigmma | Auckland web design" -> "Sigmma" (first segment of a long OG title). */
export function shortTitle(title: string): string {
  const first = title.split(/\s+[|–—·:-]\s+/)[0]?.trim();
  return first && first.length >= 2 ? first : title;
}
