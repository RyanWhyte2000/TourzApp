/** The stored metadata has labels but no IDs. Preserve every row, including
 * repeated/blank labels, using a deterministic per-label occurrence number.
 * Moving an unrelated label will not change the keys of existing rows.
 */
export function withListingMetaKeys<T extends { label: string }>(metadata: readonly T[]) {
  const occurrences = new Map<string, number>();
  return metadata.map(item => {
    const occurrence = occurrences.get(item.label) ?? 0;
    occurrences.set(item.label, occurrence + 1);
    return { item, key: JSON.stringify([item.label, occurrence]) };
  });
}
