export type MessageTree = { [key: string]: string | MessageTree };

/** "Layout.skipToContent"-style path -> text, for every string in a nested messages object. */
export function flattenMessages(tree: MessageTree, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (typeof value === "string") result[path] = value;
    else Object.assign(result, flattenMessages(value, path));
  }
  return result;
}

/** ICU placeholders such as {rate} used inside a message, sorted. */
export function placeholdersOf(message: string): string[] {
  return [...message.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1] ?? "").sort();
}
