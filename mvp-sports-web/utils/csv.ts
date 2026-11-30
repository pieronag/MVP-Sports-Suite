// Celdas de CSV seguras para abrir en Excel o Google Sheets.
// Un texto que empieza con = + - @ (o tabulador/retorno) se interpreta como fórmula: un jugador podía dejar
// el comentario =HYPERLINK("http://...?"&A1;"x") y filtrar datos al abrir la exportación. Se antepone un
// apóstrofo, que Excel muestra como texto. Los números (también negativos) se dejan tal cual.
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+([.,]\d+)?$/;

export function csvCell(value: unknown): string {
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let s = String(value ?? "");
  if (FORMULA_START.test(s) && !PLAIN_NUMBER.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const csvLine = (cells: unknown[], sep = ";") => cells.map(csvCell).join(sep);
