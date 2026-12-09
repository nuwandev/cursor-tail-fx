const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("vite");

test("saved looks restore independent snapshots and preserve the master switch", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  const original = global.localStorage;
  const data = new Map();
  global.localStorage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  try {
    const { configManager } = await server.ssrLoadModule("/src/shared/config/index.ts");
    const { library, saveLook, applyLook, removeLook } = await server.ssrLoadModule("/src/shared/config/looks.ts");
    const initial = configManager.getState();
    initial.tailEnabled = false;
    configManager.applyExternalConfig(initial);
    const first = saveLook("Everyday");
    assert.ok(first);
    assert.equal(saveLook(" everyday "), undefined);
    configManager.updateTailConfig("comet", { sizeMultiplier: 3 });
    const second = saveLook("Presentation");
    assert.ok(second);
    assert.equal(library().looks.length, 2);
    assert.ok(applyLook());
    assert.equal(configManager.getTailConfig("comet").sizeMultiplier, initial.tailConfigs.comet.sizeMultiplier);
    assert.equal(configManager.getState().tailEnabled, false);
    assert.ok(applyLook());
    assert.equal(configManager.getTailConfig("comet").sizeMultiplier, 3);
    assert.equal(saveLook("Demo", second), second);
    removeLook(first);
    removeLook(second);
    assert.equal(applyLook(), false);
    await new Promise(resolve => setTimeout(resolve, 350));
  } finally {
    global.localStorage = original;
    await server.close();
  }
});
