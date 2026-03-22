import {
  invalidFormattedJsonInput,
  validFormattedJsonInput,
  validMinifiedJsonInput,
} from "../__mocks__/mock-data";
import { minifyJsonString, prettifyJsonString, extractJsonFromString } from "../json-string";

describe("minifyJsonString", () => {
  test("should minify string if json string is valid", () => {
    const result = minifyJsonString(validFormattedJsonInput);
    expect(result).toBe(validMinifiedJsonInput);
  });

  test("should original string if json string is invalid", () => {
    const result = minifyJsonString(invalidFormattedJsonInput);
    expect(result).toBe(invalidFormattedJsonInput);
  });
});

describe("prettifyJsonString", () => {
  test("should format string if json string is valid", () => {
    const result = prettifyJsonString(validMinifiedJsonInput);
    expect(result).toBe(validFormattedJsonInput);
  });

  test("should original string if json string is invalid", () => {
    const result = prettifyJsonString(invalidFormattedJsonInput);
    expect(result).toBe(invalidFormattedJsonInput);
  });
});

describe("extractJsonFromString", () => {
  test("should extract JSON object from text prefix", () => {
    const result = extractJsonFromString('Here is your json: {"a": 1}');
    expect(result).toEqual({ a: 1 });
  });

  test("should extract JSON object with single quotes", () => {
    const result = extractJsonFromString("Here is your json: {'a': 1}");
    expect(result).toEqual({ a: 1 });
  });

  test("should extract JSON array from text", () => {
    const result = extractJsonFromString('Prefix [1, 2, 3] suffix');
    expect(result).toEqual([1, 2, 3]);
  });

  test("should extract nested JSON object", () => {
    const result = extractJsonFromString('Before {"a": {"b": [1, 2]}} after');
    expect(result).toEqual({ a: { b: [1, 2] } });
  });

  test("should handle brackets inside strings", () => {
    const result = extractJsonFromString('Text {"a": "string } with bracket"} more');
    expect(result).toEqual({ a: "string } with bracket" });
  });

  test("should return null when no valid JSON found", () => {
    const result = extractJsonFromString('No json here');
    expect(result).toBeNull();
  });

  test("should return null for empty string", () => {
    const result = extractJsonFromString('');
    expect(result).toBeNull();
  });

  test("should extract first valid JSON when multiple candidates", () => {
    const result = extractJsonFromString('{"first": 1} {"second": 2}');
    expect(result).toEqual({ first: 1 });
  });
});
