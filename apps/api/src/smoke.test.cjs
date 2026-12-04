const { test } = require("node:test");

test("API smoke test placeholder", () => {});

// Remove after verifying that failed CI prevents merging.
test("Intentional failure to verify the PR merge gate", () => {
  throw new Error("Intentional CI failure: verify merge is blocked, then remove this test.");
});

//
