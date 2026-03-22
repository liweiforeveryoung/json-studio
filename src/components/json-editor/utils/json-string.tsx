import dirtyJson from "dirty-json";

/**
 * Minify a Json string
 */
export const minifyJsonString = (jsonString: string): string => {
  try {
    return JSON.stringify(JSON.parse(jsonString), null);
  } catch (err) {
    return jsonString;
  }
};

/**
 * Prettify/Format Json string
 */
export const prettifyJsonString = (jsonString: string): string => {
  try {
    return JSON.stringify(JSON.parse(jsonString), null, "\t");
  } catch (err) {
    return jsonString;
  }
};

export const parseJsonSchemaString = (jsonString: string): Record<string, unknown> => {
  try {
    return JSON.parse(jsonString);
  } catch (err) {
    // try to throw a more detailed error message using validate
    // validateString(jsonString);
    // rethrow the original error
    return {};
  }
};

/**
 * Extract a valid JSON object or array from a string that may contain extra text.
 * Uses a stack-based algorithm to find the first valid JSON fragment.
 */
export const extractJsonFromString = (text: string): any => {
  // If empty string or not a string, return null
  if (!text || typeof text !== 'string') return null;

  // Collect all possible starting points
  const startIndices: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{' || text[i] === '[') {
      startIndices.push(i);
    }
  }

  for (const startIndex of startIndices) {
    const stack: string[] = [];
    let inString = false;
    let stringBoundaryChar = '';
    let isEscaping = false;

    for (let i = startIndex; i < text.length; i++) {
      const char = text[i];

      if (isEscaping) {
        isEscaping = false;
        continue;
      }

      if (char === '\\') {
        isEscaping = true;
        continue;
      }

      if (inString) {
        if (char === stringBoundaryChar) {
          inString = false;
        }
        continue;
      }

      if (char === '"' || char === "'") {
        inString = true;
        stringBoundaryChar = char;
        continue;
      }

      if (char === '{' || char === '[') {
        stack.push(char);
      } else if (char === '}' || char === ']') {
        const last = stack.pop();
        if (
          (char === '}' && last !== '{') ||
          (char === ']' && last !== '[')
        ) {
          // Mismatch, break out of this start index attempt
          break;
        }

        if (stack.length === 0) {
          // Found a complete block
          const candidate = text.substring(startIndex, i + 1);
          try {
            // Use dirtyJson to parse candidate (supports single quotes, etc.)
            return dirtyJson.parse(candidate);
          } catch (e) {
            // Parsing failed, continue to next candidate
            break;
          }
        }
      }
    }
  }
  
  return null;
};
