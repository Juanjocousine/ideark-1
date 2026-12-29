import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const informe = resolve(root, "interno/fabrica/informe.json");
const catalogo = resolve(root, "demos/muestras/index.html");

test("la ayuda de la fabrica no regenera demos ni el informe", () => {
  const antesInforme = statSync(informe).mtimeMs;
  const antesCatalogo = statSync(catalogo).mtimeMs;
  const result = spawnSync(process.execPath, ["scripts/fabrica/cli.mjs", "--help"], {
    cwd: root,
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /no escribe archivos/);
  assert.equal(statSync(informe).mtimeMs, antesInforme);
  assert.equal(statSync(catalogo).mtimeMs, antesCatalogo);
});
