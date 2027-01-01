# Demonstrations of the Alloy Forge packages

These scripts run the real Alloy Forge in a browser, on boards that do not exist, and record what it draws and says. The pages play the recording with `apps/asoc-com/src/store/kits/forge-scene.js`, so a visitor sees the app's own shapes and numbers without loading the app.

You need an Alloy checkout with `forge/dist` built (`npm run build` in `forge/`), and Playwright with Chromium.

```
export ALLOY_REPO=/path/to/alloy PLAYWRIGHT=/folder/that/holds/node_modules
cd extensions/tools/forge-scenes
node scenes.mjs /tmp/raw print-cost                          # runs every choice and records it
node pack.mjs /tmp/raw ../../alloy-forge/listing print-cost  # writes listing/print-cost/scene.bin
node shots.mjs /tmp/shots print-cost                         # two pictures of the app, computer and phone
```

- `recipes.mjs`: the board, the choices a visitor gets, and the steps each one takes in the app.
- `say.mjs`: which of the app's numbers and sentences stand beside the model, and the color scale. It shortens and orders them. It never makes one up.

Record again when a package or the case generator changes. A recording holds no name, path or date.
