// helpers.js

/**
 * Set value to nested object using array path.
 * Example path: ["address", "city"]
 */
function setNested(obj, pathArr, value) {
  let current = obj;

  for (let i = 0; i < pathArr.length; i++) {
    const key = pathArr[i];

    if (i === pathArr.length - 1) {
      current[key] = value; // final key → set value
    } else {
      if (!current[key] || typeof current[key] !== "object") {
        current[key] = {}; // create nested object if missing
      }
      current = current[key];
    }
  }
}

/**
 * Convert CSV row (array) into nested object based on dotted headers.
 */
function rowToObject(headers, row) {
  const obj = {};

  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    const value = row[i] === undefined ? null : row[i];

    const pathArr = header.split(".");
    setNested(obj, pathArr, value);
  }

  return obj;
}

/**
 * Build database payload:
 * - Combine firstName + lastName → name
 * - Extract address JSON
 * - Extract additional_info JSON (remove mandatory fields)
 */
function buildDbPayload(obj) {
  const first = obj?.name?.firstName || "";
  const last = obj?.name?.lastName || "";
  const age = obj?.age ? Number(obj.age) : null;

  const fullName = `${first} ${last}`.trim();

  const address = obj.address ? obj.address : null;

  // Clone object to remove mandatory fields
  const additional = JSON.parse(JSON.stringify(obj));

  // Remove name fields
  if (additional.name) {
    delete additional.name.firstName;
    delete additional.name.lastName;

    if (Object.keys(additional.name).length === 0) {
      delete additional.name;
    }
  }

  // Remove age
  delete additional.age;

  // Remove address
  if (additional.address) {
    delete additional.address;
  }

  return {
    name: fullName,
    age,
    address,
    additional_info: Object.keys(additional).length ? additional : null,
  };
}

/**
 * Determine age bucket
 */
function ageBucket(age) {
  if (!age || isNaN(age)) return "invalid";

  if (age < 20) return "lt20";
  if (age <= 40) return "20_40";
  if (age <= 60) return "40_60";

  return "gt60";
}

module.exports = {
  rowToObject,
  buildDbPayload,
  ageBucket,
};
