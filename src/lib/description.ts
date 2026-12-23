/** A product description from admin, split into paragraphs and bullet lists ("• Easy to clean: wipe with a cloth"). */
export type DescriptionBlock = { type: "text"; text: string } | { type: "list"; items: { label: string; text: string }[] };

export function descriptionBlocks(value: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const raw of value.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[•●▪*-]\s+(.+)$/.exec(line);
    if (!bullet) {
      blocks.push({ type: "text", text: line });
      continue;
    }
    // A short lead-in before a colon is shown in bold; longer text or a time like 10:30 is left alone.
    const parts = /^([^:]{2,40}):\s+(.+)$/.exec(bullet[1]);
    const item = parts ? { label: parts[1], text: parts[2] } : { label: "", text: bullet[1] };
    const last = blocks.at(-1);
    if (last?.type === "list") last.items.push(item);
    else blocks.push({ type: "list", items: [item] });
  }
  return blocks;
}
