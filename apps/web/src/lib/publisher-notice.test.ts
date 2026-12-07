import { expect, it } from "vitest";
import { publisherNotice } from "./publisher-notice";
it("shows copyright and distribution notices without module implementation fields", () => {
  const text = publisherNotice(
    JSON.stringify({
      description: "A source edition",
      datapath: "./modules/example",
      copyright: "Example author",
      about: 'Text\\par <a href="https://example.org/license">License</a>',
      distributionlicense: "Public Domain",
    }),
  );
  expect(text).toContain("Example author");
  expect(text).toContain("License (https://example.org/license)");
  expect(text).toContain("Public Domain");
  expect(text).not.toContain("datapath");
  expect(publisherNotice("An ordinary publisher notice.")).toBe(
    "An ordinary publisher notice.",
  );
});
