import { describe, it, expect } from "vitest";
import { csvCell, csvLine } from "../utils/csv";

describe("celdas CSV", () => {
  it("neutraliza textos que Excel ejecutaría como fórmula", () => {
    expect(csvCell('=HYPERLINK("http://x";"y")')).toBe(`"'=HYPERLINK(""http://x"";""y"")"`);
    expect(csvCell("+56 9 1234")).toBe(`"'+56 9 1234"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(csvCell("-cmd")).toBe(`"'-cmd"`);
  });
  it("deja los números como números, también negativos", () => {
    expect(csvCell(-5000)).toBe("-5000");
    expect(csvCell("-5000")).toBe(`"-5000"`);
    expect(csvCell("12,5")).toBe(`"12,5"`);
  });
  it("escapa comillas y vacíos", () => {
    expect(csvLine(['Juan "el 9"', null, undefined])).toBe(`"Juan ""el 9""";"";""`);
  });
});
