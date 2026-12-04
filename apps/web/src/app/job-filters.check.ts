import assert from "node:assert/strict";
import { filterParams, parseFilters } from "./job-filters";

const filters = parseFilters(
  new URLSearchParams(
    "keyword=Angular+%26+Nest&location=Tbilisi&workplace=REMOTE&employment=FULL_TIME&experience=SENIOR&minSalary=0&maxSalary=90000",
  ),
);
const serialized = new URLSearchParams();
for (const [key, value] of Object.entries(filterParams(filters))) {
  if (value !== null) serialized.set(key, String(value));
}
assert.deepEqual(
  parseFilters(serialized),
  filters,
  "Search filters survive URL serialization and reload",
);
const invalid = parseFilters(
  new URLSearchParams("minSalary=-1&maxSalary=Infinity&workplace=invalid&experience=invalid"),
);
assert.equal(invalid.minSalary, null);
assert.equal(invalid.maxSalary, null);
assert.equal(invalid.workplace, "");
assert.equal(invalid.experience, "");
assert.equal(parseFilters(new URLSearchParams("minSalary=abc")).minSalary, null);
assert.ok(
  Object.values(filterParams(parseFilters(new URLSearchParams()))).every((value) => value === null),
  "Clearing filters removes all search query parameters",
);
console.log("Job filter URL checks passed");
