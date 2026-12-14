import { join } from "path";
import { ARTICLES_DIR, resolveArticlePath } from "../../src/common/article-file";

describe("resolveArticlePath", () => {
  it("resolves a generated article file name inside the articles folder", () => {
    const name = "028aef39b601d93ddcfa39d6737b3b0a6c7b439e.html";

    expect(resolveArticlePath(name)).toBe(join(ARTICLES_DIR, name));
  });

  it.each([
    "../../../package.json",
    "..%2F..%2F..%2Fpackage.json",
    "../.env",
    "..\\..\\.env",
    "/etc/passwd",
    "abc.html/../../x.html",
    "028aef39.html.bak",
    "028AEF39.html",
    ".html",
    "",
  ])("rejects %p", (name) => {
    expect(resolveArticlePath(name)).toBeNull();
  });
});
