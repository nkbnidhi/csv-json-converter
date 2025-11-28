// csvParser.js
const { StringDecoder } = require('string_decoder');

/**
 * Custom CSV Parser (Async Generator)
 * - Reads data as a stream
 * - Handles quoted fields
 * - Handles commas inside quotes
 * - Handles newlines inside quotes
 * - Handles escaped double quotes ("")
 */
async function* parseCsvStream(stream) {
  const decoder = new StringDecoder('utf8');
  let buffer = '';
  let headers = null;

  for await (const chunk of stream) {
    buffer += decoder.write(chunk);

    let start = 0;
    let inQuotes = false;

    for (let i = 0; i < buffer.length; i++) {
      const char = buffer[i];

      if (char === '"') {
        // escaped double quote
        if (inQuotes && buffer[i + 1] === '"') {
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      }

      // newline found AND we are not inside quotes → this ends a row
      if ((char === '\n' || char === '\r') && !inQuotes) {
        const line = buffer.slice(start, i);
        start = i + 1; // move pointer to next character

        const parsedRow = parseCsvLine(line);

        if (!headers) {
          headers = parsedRow.map(h => h.trim());
          parseCsvStream.headers = headers; // expose
        } else {
          yield parsedRow;
        }
      }
    }

    buffer = buffer.slice(start);
  }

  // Handle last line (no newline at end)
  if (buffer.length > 0) {
    const parsedRow = parseCsvLine(buffer);

    if (!headers) {
      headers = parsedRow.map(h => h.trim());
      parseCsvStream.headers = headers;
    } else {
      yield parsedRow;
    }
  }
}

/**
 * Parse a SINGLE CSV line into array of fields.
 */
function parseCsvLine(line) {
  const result = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      // escaped double quote ("")
      if (inQuotes && line[i + 1] === '"') {
        field += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(field);
      field = '';
    } else {
      field += char;
    }
  }

  result.push(field); // last field

  return result;
}

module.exports = { parseCsvStream };
