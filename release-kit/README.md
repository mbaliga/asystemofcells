# How a build gets to people

The same steps for every app. One version, one line for each change, one release, and the site keeps up by itself.

## While you work

1. **Write the line with the change.** It goes under "Unreleased" in `CHANGELOG.md`, in the words of someone who uses the app.
   The check on the pull request asks for it. If nobody will notice the change, write `Changelog: none, <why>` in the commit.
2. **Found something broken, or decided what comes next?** Add it to `issues` or `roadmap` in `release/app.json`, with where it comes from. No dates.

## When it is time for a version

3. **Cut it.** `node tools/release/release.mjs cut 1.3.0` names the version, raises the build number and writes Google Play's notes. Review it as a pull request.
4. **Merge, then build.** On GitHub: Actions, Signed release, Run workflow. The signing key stays in the repository's secrets. Nobody reads it.
5. **A draft release appears**, with the files named after the version, the notes and the checksums. Only you can see it.
6. **Try the file on a real device**, with the app's `DEVICE_CHECKS.md`.
7. **Upload to the stores.** The store's file is in the draft. Every upload is yours.
8. **Press Publish on the draft.** That makes the tag and the lasting download address.

## After

9. **The site opens a pull request** within a day, with the new version, its notes and its files. Merging it updates the app's page.
10. **When a store lets it through**, change that device's `state` in `release/app.json` to `testing` or `released` and add the store's address.

## Rules that the checks keep

- A version and a build number are never used twice. Two different files with one name can't be told apart later.
- A file people download is always on a release. Files on a build page expire.
- Nothing signed with a test key goes out.
- A device with nothing to download has no link.
- A private repository only builds on its owner's own runner, and its page has no "Find it on GitHub".

## Things to know

- **Google Play and GitHub files don't mix.** Play signs the app again with its own key, so a phone that has one can't be updated by the other.
  To offer the same app in both places, download the signed universal APK from Play Console (App bundle explorer) and use that one in the draft.
- **iPhone, iPad and Mac** need Apple's developer program. **Windows and Mac files** warn people until they are signed.
- A first release on Play from a personal account needs 12 testers for 14 days first.

## Putting it in an app

Copy `tools/release`, `.github/workflows/release-check.yml`, `.github/workflows/release-draft.yml`, `CHANGELOG.md` and `release/app.json` into the repository.
Fill in `app.json`. In `release-draft.yml`, list the workflows that make the app's signed files.
If the build number comes from CI, take `version` out of `app.json`.
