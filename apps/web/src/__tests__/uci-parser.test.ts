import { describe, it, expect } from "vitest";
import { parseInfoLine, parseBestMove } from "../lib/chess/uci-parser";

describe("parseInfoLine", () => {
  it("parses a standard info line with cp score", () => {
    const line = "info depth 20 seldepth 28 multipv 1 score cp 35 nodes 1234 pv e2e4 e7e5 g1f3";
    const result = parseInfoLine(line);

    expect(result).toEqual({
      pvIndex: 1,
      depth: 20,
      score: { type: "cp", value: 35 },
      moves: ["e2e4", "e7e5", "g1f3"],
    });
  });

  it("parses a mate score", () => {
    const line = "info depth 15 multipv 2 score mate 3 pv d1h5 f7f6 h5f7";
    const result = parseInfoLine(line);

    expect(result).toEqual({
      pvIndex: 2,
      depth: 15,
      score: { type: "mate", value: 3 },
      moves: ["d1h5", "f7f6", "h5f7"],
    });
  });

  it("parses negative cp score", () => {
    const line = "info depth 18 multipv 1 score cp -142 pv e7e5";
    const result = parseInfoLine(line);

    expect(result).toEqual({
      pvIndex: 1,
      depth: 18,
      score: { type: "cp", value: -142 },
      moves: ["e7e5"],
    });
  });

  it("parses negative mate score", () => {
    const line = "info depth 12 multipv 1 score mate -2 pv e1g1 d8h4";
    const result = parseInfoLine(line);

    expect(result).toEqual({
      pvIndex: 1,
      depth: 12,
      score: { type: "mate", value: -2 },
      moves: ["e1g1", "d8h4"],
    });
  });

  it("defaults multipv to 1 when absent", () => {
    const line = "info depth 10 score cp 0 pv e2e4";
    const result = parseInfoLine(line);

    expect(result?.pvIndex).toBe(1);
  });

  it("handles info line with promotion moves", () => {
    const line = "info depth 20 multipv 1 score cp 900 pv e7e8q";
    const result = parseInfoLine(line);

    expect(result?.moves).toEqual(["e7e8q"]);
  });

  it("returns null for non-info lines", () => {
    expect(parseInfoLine("bestmove e2e4")).toBeNull();
    expect(parseInfoLine("uciok")).toBeNull();
    expect(parseInfoLine("")).toBeNull();
  });

  it("returns null when depth is missing", () => {
    const line = "info score cp 35 pv e2e4";
    expect(parseInfoLine(line)).toBeNull();
  });

  it("returns null when score is missing", () => {
    const line = "info depth 20 pv e2e4";
    expect(parseInfoLine(line)).toBeNull();
  });

  it("handles info line with no pv", () => {
    const line = "info depth 5 multipv 1 score cp 12";
    const result = parseInfoLine(line);

    expect(result).toEqual({
      pvIndex: 1,
      depth: 5,
      score: { type: "cp", value: 12 },
      moves: [],
    });
  });
});

describe("parseBestMove", () => {
  it("extracts bestmove", () => {
    expect(parseBestMove("bestmove e2e4 ponder e7e5")).toBe("e2e4");
  });

  it("extracts bestmove without ponder", () => {
    expect(parseBestMove("bestmove g1f3")).toBe("g1f3");
  });

  it("returns null for non-bestmove lines", () => {
    expect(parseBestMove("info depth 20 score cp 35 pv e2e4")).toBeNull();
    expect(parseBestMove("uciok")).toBeNull();
  });
});
