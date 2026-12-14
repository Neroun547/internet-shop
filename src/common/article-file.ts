import { resolve, sep } from "path";

// Folder with the articles' HTML files.
export const ARTICLES_DIR = resolve("views/articles/articles");

// Article file names are generated as randomBytes(20).toString("hex") + ".html".
const ARTICLE_FILENAME = /^[a-f0-9]+\.html$/;

// Full path of an article file, or null when `filename` is not a valid article file name.
// `filename` comes from the URL, so anything else (e.g. an encoded "../") is rejected,
// and the resolved path is also checked to stay inside ARTICLES_DIR.
export function resolveArticlePath(filename: string): string | null {
    if (typeof filename !== "string" || !ARTICLE_FILENAME.test(filename)) {
        return null;
    }
    const path = resolve(ARTICLES_DIR, filename);

    return path.startsWith(ARTICLES_DIR + sep) ? path : null;
}
