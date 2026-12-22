# Counter for Android

The owner's orders app for the asystemofcells shop. Orders arrive, the owner accepts or rejects, the customer pays, then it is made, packed, sent and delivered. One user.

- **`:core`** is plain Kotlin with no Android in it: the order model, the state machine, prices, the inbox, the queue's rules, search, alerts and wording.
- **`:data`** talks to the owner endpoints and keeps the orders and the queue on the phone.
- **`:app`** is the screens (Compose). Orders is home, the Cabinet is to the left, Settings to the right. Search and an order open over the top. An order's state is a cell's shape and a word, never a colour alone.

## What it does

- First run: the shop's address and the owner token, checked against the shop before they are kept.
- Orders grouped by what they need next. Open one to accept (at the quoted total, or another with a note), reject with a reason, start, finish, send with tracking, and close as delivered.
- Every action is written to the phone before it is sent. Without a connection it waits and goes out by itself later, once. A retry reads the order first, because the server would otherwise mail the customer twice.
- The Cabinet: what is on hold, available and sold; mark a one-off sold in person; rebuild the site.
- Search over the last 14 months, or paste an order number.
- Alerts for new, paid, cancelled and expired orders, from a check every 15 minutes or slower. With an ntfy topic, the list also updates live while the app is open. For instant alerts when it is closed, use the ntfy app on the same topic: the server's messages carry a link that opens the order here.

## Not in it

- **Vacation mode and print capacity** need server support first, so they are not shown.
- **A photo of the package** on dispatch: the server has nowhere to put it.
- **An always-on connection.** It would need a foreground service, and Play asks for a declaration and a video for one. The check every 15 minutes and the ntfy app cover it.
- **The Hyle design system** as a dependency. Its colours and cell are written out in `Theme.kt` and `Cells.kt`; the lettering is Hyle Deco (OFL, `app/src/main/assets/licenses/`).
- The Orrery widget, the Wear OS glance, and the shared crash-recovery screen.
- The spec asked for a Room database; the orders and the queue are small JSON files, replaced whole, which one person's shop does not outgrow.

## What is proven

CI (`.github/workflows/counter-app.yml`, at the repo root) runs the `:core` tests, the client against the real server code in `api/counter/` with an in-memory ledger, and every main screen drawn and pressed on the JVM. Its emulator job installs the app on Android 16 and uses it from first run to delivery against that same local server. **It has not been on a phone, nor talked to the live shop:** see `DEVICE_CHECKS.md`.

```
./gradlew :core:test                    # JDK 21 only
./gradlew :app:assembleDebug            # needs ANDROID_HOME
node counter-app/tools/dev-counter.mjs  # a local shop to try it against, from the repo root (debug builds only)
node counter-app/tools/gen-fixtures.mjs # remake the fixtures that :core is checked against, from the repo root
```

`.github/workflows/signed-release.yml` builds the bundle and APK for Play and signs them when the four `ANDROID_*` secrets are set.

## Its name on Play

The application ID is `com.asystemofcells.counter`, as `docs/handoff/09_COUNTER_APP.md` says. The other apps use `com.asoc.*`. It cannot change after the first upload.

## Where it lives

It is laid out to be lifted into its own repo, `mbaliga/asoc-counter-app`. The two workflows, and the tests that use `api/counter/`, would need to come along.

```
git subtree split --prefix=counter-app -b counter-app-only
```
