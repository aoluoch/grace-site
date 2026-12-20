/** Reads CSV, including quoted fields with commas, quotes and line breaks. */
export function parseCsv(text: string): Record<string, string>[] {
  const table: string[][] = [[]];
  let field = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (input[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "," || char === "\n") {
      table[table.length - 1].push(field);
      field = "";
      if (char === "\n") table.push([]);
    } else field += char;
  }
  table[table.length - 1].push(field);
  const [header, ...body] = table;
  const names = header.map((name) => name.trim().toLowerCase().replace(/\s+/g, "_"));
  return body
    .filter((cells) => cells.some((cell) => cell.trim()))
    .map((cells) => Object.fromEntries(names.map((name, index) => [name, (cells[index] ?? "").trim()])));
}

/**
 * Writes CSV for spreadsheets. Text that a spreadsheet would run as a formula
 * is made plain, since names and emails come from the public.
 */
export function toCsv(header: string[], body: (string | number | null | boolean)[][]): string {
  const cell = (value: string | number | null | boolean) => {
    let text = value === null ? "" : String(value);
    if (typeof value === "string" && /^[=+\-@\t]/.test(text)) text = `'${text}`;
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [header, ...body].map((row) => row.map(cell).join(",")).join("\n");
}

export function download(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
