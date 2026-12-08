const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const code = fs.readFileSync(path.join(root, "scripts/main.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));

function loadModule() {
  const hooks = new Map();
  const settings = new Map();
  const registrations = [];
  const calls = [];
  const originalResult = Symbol("original result");
  const context = vm.createContext({
    Hooks: {
      once: (event, fn) => hooks.set(event, fn),
      on: (event, fn) => hooks.set(event, fn),
    },
    game: {
      settings: {
        register(id, key, config) {
          registrations.push({ id, key, config });
          settings.set(key, config.default);
        },
        get: (_id, key) => settings.get(key),
      },
    },
    console: { log() {} },
  });
  vm.runInContext(code, context, { filename: "main.js" });
  hooks.get("init")();
  class Handler {
    getSize(...args) {
      calls.push({ receiver: this, args });
      return originalResult;
    }
  }
  const handler = new Handler();
  const patch = (instance = handler) => hooks.get("aa.preDataSanitize")(instance);
  return { hooks, settings, registrations, calls, originalResult, Handler, handler, patch };
}

function token(width = 1, height = width, scale = 1, ringScale = 1) {
  return {
    document: {
      width, height, level: "v14-level",
      texture: { scaleX: scale, scaleY: scale },
      ring: { enabled: true, subject: { scale: ringScale } },
    },
  };
}

test("V14 manifest has resolvable files, translations and dependency requirements", () => {
  assert.deepEqual(manifest.compatibility, { minimum: "14", verified: "14", maximum: "14" });
  assert.ok(manifest.download.endsWith(`/v${manifest.version}/module.zip`));
  assert.ok(manifest.manifest.endsWith("/releases/latest/download/module.json"));
  const dependencies = new Map(manifest.relationships.requires.map(dep => [dep.id, dep]));
  assert.equal(dependencies.get("autoanimations").compatibility.minimum, "8.0.0");
  assert.equal(dependencies.get("sequencer").compatibility.minimum, "4.2.3");
  for (const file of manifest.esmodules) assert.ok(fs.existsSync(path.join(root, file)));
  let keys;
  for (const language of manifest.languages) {
    const translations = JSON.parse(fs.readFileSync(path.join(root, language.path), "utf8"));
    const currentKeys = Object.keys(translations).sort();
    if (keys) assert.deepEqual(currentKeys, keys);
    keys = currentKeys;
  }
});

test("world setting is enabled by default and the hook patches before sizing", () => {
  const env = loadModule();
  const registration = env.registrations[0];
  assert.equal(registration.id, manifest.id);
  assert.equal(registration.config.scope, "world");
  assert.equal(registration.config.default, true);
  assert.equal(env.handler.getSize(false, 1, token()), env.originalResult);
  env.patch();
  assert.equal(env.handler.getSize(false, 1, token()), 1.5);
});

test("fractional, normal, large and rectangular footprints ignore all visual scales", () => {
  const { handler, patch } = loadModule();
  patch();
  for (const [width, height, expected] of [[0.5, 0.5, 0.75], [1, 1, 1.5], [2, 2, 3], [0.5, 2, 3]]) {
    for (const scale of [0.25, 1, 2, 4, -2]) {
      for (const ringScale of [0.5, 1, 3]) {
        assert.equal(handler.getSize(false, 1, token(width, height, scale, ringScale)), expected);
      }
    }
  }
});

test("TokenDocument input works and visual fields are never read", () => {
  const { handler, patch } = loadModule();
  patch();
  const document = { width: 0.5, height: 0.5, level: "v14-level" };
  for (const field of ["texture", "ring"]) {
    Object.defineProperty(document, field, { get() { throw new Error(`Read visual field: ${field}`); } });
  }
  assert.equal(handler.getSize(false, 1, document), 0.75);
  assert.equal(handler.getSize(false, 1, { document }), 0.75);
});

test("animation multipliers and radius options retain their meanings", () => {
  const { handler, patch } = loadModule();
  patch();
  const small = token(0.5, 0.5, 4, 3);
  const large = token(2, 2, 4, 3);
  assert.equal(handler.getSize(false, 2, small), 1.5);
  assert.equal(handler.getSize(false, 0, large), 0);
  assert.equal(handler.getSize(true, 3, small, false), 6);
  assert.equal(handler.getSize(true, 3, large, false), 6);
  assert.equal(handler.getSize(true, 3, small, true), 6.5);
  assert.equal(handler.getSize(true, 3, large, true), 8);
});

test("disabling the setting forwards the receiver, arguments and original result", () => {
  const env = loadModule();
  env.patch();
  env.settings.set("enabled", false);
  const args = [true, 3, token(2, 2, 4, 3), true];
  assert.equal(env.handler.getSize(...args), env.originalResult);
  assert.equal(env.calls[0].receiver, env.handler);
  assert.deepEqual(env.calls[0].args, args);
  env.settings.set("enabled", true);
  assert.equal(env.handler.getSize(...args), 8);
});

test("repeated animations patch the shared prototype only once", () => {
  const env = loadModule();
  env.patch();
  const first = env.Handler.prototype.getSize;
  env.patch(new env.Handler());
  env.patch();
  assert.equal(env.Handler.prototype.getSize, first);
  assert.equal(new env.Handler().getSize(false, 1, token(2)), 3);
  assert.doesNotThrow(() => env.patch(null));
  assert.doesNotThrow(() => env.patch({}));
});

test("official AA bundle still emits the hook and supports the patched sizing contract", {
  skip: !process.env.AA_BUNDLE_PATH && "Set AA_BUNDLE_PATH to the official dist/autoanimations.js",
}, () => {
  const bundle = fs.readFileSync(process.env.AA_BUNDLE_PATH, "utf8");
  assert.match(bundle, /Hooks\.callAll\("aa\.preDataSanitize",handler,/);
  const start = bundle.indexOf("getSize(isRadius=");
  const end = bundle.indexOf("getDistance(", start);
  assert.ok(start >= 0 && end > start, "AAHandler sizing method was found");
  const method = bundle.slice(start, end);
  const Handler = vm.runInNewContext(`(class { ${method} })`);
  const handler = new Handler();
  assert.equal(handler.getSize(false, 1, token(1, 1, 4)), 6);
  const env = loadModule();
  env.patch(handler);
  assert.equal(handler.getSize(false, 1, token(1, 1, 4)), 1.5);
  assert.equal(handler.getSize(false, 1, token(0.5, 0.5, 4)), 0.75);
  env.settings.set("enabled", false);
  assert.equal(handler.getSize(false, 1, token(1, 1, 4)), 6);
});
