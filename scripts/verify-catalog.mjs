import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../site/", import.meta.url));
const window = {};
runInNewContext(readFileSync(site + "catalog-data.js", "utf8"), { window });

const items = window.iconCatalog;
assert.ok(Array.isArray(items) && items.length > 0, "The catalog is empty");
const ids = new Set();
for (const item of items) {
    assert.match(item.id, /^[0-9]+-[a-z0-9-]+$/);
    assert.ok(item.name && item.category && item.keywords, item.id);
    assert.ok(!ids.has(item.id), "Duplicate item: " + item.id);
    ids.add(item.id);
    for (const variant of ["A", "B", "C"]) {
        const stem = site + "assets/";
        const file = item.id + "-" + variant;
        assert.ok(existsSync(stem + "thumbs/" + file + ".webp"), file);
        for (const folder of ["transparent", "blue-background"]) {
            const data = readFileSync(stem + folder + "/" + file + ".png");
            assert.equal(data.subarray(1, 4).toString(), "PNG", file);
            assert.equal(data.readUInt32BE(16), 1254, file);
            assert.equal(data.readUInt32BE(20), 1254, file);
            assert.equal(data[25], folder === "transparent" ? 6 : 2, file);
        }
    }
}

for (const name of ["index.html", "styles.css", "catalog.js"]) {
    assert.ok(readFileSync(site + name, "utf8").length > 100, name);
}
console.log("Catalog verified:", ids.size, "icons");
