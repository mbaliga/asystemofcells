// Per-app privacy and terms content. Facts are taken from each app's product
// file in src/content/products (the "neverHappens", permissions and FAQ lines,
// which were read from the app's own source). Where an app is not released
// the page says so and promises nothing it cannot check. Edit here, not in the
// two route files.
export const APP_LEGAL = {
  nooz: { name: 'Nooz', kind: 'app', status: 'beta' },
  odyssey: { name: 'Odyssey', kind: 'app', status: 'beta', extraTerms: [
    "Odyssey stages scenes from Homer's Odyssey as an artistic interpretation, not a scholarly reconstruction: it takes liberties with ships, the order of episodes and timing, and its sky and weather follow your real location. Its captions follow Homer closely, but it is not a substitute for reading the poem or for a teacher.",
  ] },
  crocodyl: { name: 'Crocodyl', kind: 'app', status: 'beta', extraTerms: [
    "Crocodyl is a training aid, not a medical device. Its recovery, pain and injury guidance has not had clinical review. Pose and shot detection have not been validated at a range, so do not rely on it for safety. Stop if something hurts and ask a qualified person.",
  ] },
  hafx: { name: 'HAfx (Haptics Workbench)', kind: 'app', status: 'beta', extraTerms: [
    "How an effect feels depends on your phone's vibration motor. It has been checked on the maker's own phone only, so it may feel different, or play in a simpler form, on yours.",
  ] },
  ebbflow: { name: 'Ebbflow', kind: 'app', status: 'beta', extraTerms: [
    "Ebbflow reports whether an EEG signal is clean. It does not measure focus or health and is not a medical device. It is not yet released and has not been run on a headset.",
  ] },
  globe: { name: 'Globe watch face', kind: 'watchface', status: 'soon' },
  bocal: { name: 'Bocal', kind: 'app', status: 'soon', extraTerms: [
    "Bocal is a learning aid. Its fingering charts follow published references and no teacher has reviewed them; saxophone altissimo fingerings are marked Unverified. Its practice score reflects only pitch accuracy, steadiness, rhythm taps, fingering checks and the range of notes heard. Two 3D models in Bocal are by other people under CC BY 4.0; credits are in the app.",
  ] },

  timely: { name: 'Timely', kind: 'watchface', status: 'soon',
    summary: 'Timely is not released, so it collects and sends nothing. When it is released, what it sends, if anything, will be listed here.',
    facts: ['Nothing is released, so nothing is sent anywhere.', 'No app in this house has telemetry wired in, and Timely will not be the first.'] },

  'figma-suite': { name: 'Figma suite', kind: 'plugins', status: 'soon',
    summary: 'The Figma plugins keep their settings on your own machine. The two free plugins declare no network domains.',
    facts: [
      'The two free plugins, Haptics and DeskPets, declare no network domains in their build files.',
      'The two paid plugins declare one domain, Lemon Squeezy, for licence checks. No licence call is wired into either yet.',
      'No analytics, telemetry or ad code was found in the suite.',
      'Settings stay in figma.clientStorage on your own machine, which Figma does not sync.',
    ],
    extraTerms: ['Paid plugins are sold and licensed through Lemon Squeezy under its terms.'] },

  'hyle-deco': { name: 'Hyle Deco', kind: 'typeface', status: 'live',
    summary: 'Hyle Deco is a font. A font file runs no code, so there is nothing to collect data and nothing to grant permission for.',
    facts: [
      'There is no app, no manifest and no permission to grant.',
      'The repository holds no analytics or telemetry code.',
      "The specimen page loads both fonts from this site's own origin, not from a third-party font host.",
    ],
    termsKind: 'font' },

  asom: { name: 'ASOM', kind: 'app', status: 'soon',
    summary: 'ASOM is a model-routing service that runs on your phone. It has no analytics or telemetry. If you route to a cloud provider, your prompt goes to that provider and nowhere else.',
    facts: [
      'No analytics, crash reporting or telemetry library is in the code or the manifests, and there is no Play Services or Firebase dependency.',
      'The server binds to 127.0.0.1 only, and cleartext traffic is refused for every address except localhost.',
      'Provider keys are never returned by an API, written to logs or put in the ledger.',
    ],
    optional: ['If you route to a cloud provider, your prompt goes to that provider and nowhere else, under that provider’s own terms.'],
    perms: ['Internet: for cloud calls and downloads, and Android also gates loopback sockets on it. The server itself accepts connections from the phone only.', 'Foreground service, notifications and boot completed.'] },

  fylz: { name: 'Fylz', kind: 'app', status: 'building',
    summary: 'Fylz is a file manager. It has no analytics or telemetry. The internet permission serves network locations you add and the optional AI client you point at your own endpoint.',
    facts: [
      'No analytics or telemetry dependency is declared in the build file, and cleartext traffic is switched off.',
      'Browsing local files does not use the internet.',
      'Declining All files access does not lock you out; Fylz falls back to the Storage Access Framework.',
      'Version history, the operation journal, backup plans and the recycle bin are stored on your phone. Backups go only to a folder you choose, and a restore writes to a new folder.',
      'Archives are created and opened on the device. A password you set for a ZIP is used to encrypt it and is not stored or sent.',
    ],
    optional: ['Network locations you add (WebDAV, SFTP, SMB, S3-compatible) connect to the servers you name.', 'If you point the AI client at your own endpoint, your text goes there and nowhere else.'],
    perms: ['Internet: network locations and the optional AI client.', 'All files access: to browse shared local volumes without a picker.', 'Foreground service (data sync) and vibration.'] },

  fotoz: { name: 'Fotoz', kind: 'app', status: 'building',
    extraTerms: [
      "Fotoz is source-available under the PolyForm Noncommercial License 1.0.0: free to read and to use for noncommercial purposes, with commercial use needing a licence from the maker.",
      "Fotoz edits and moves your own photos and videos. It works in new files by default and asks Android before it replaces or permanently deletes anything, but keep your own backups of photos you cannot replace.",
      "A password-protected folder is an access gate inside the app. It does not encrypt or move your files, so other apps that have photo access can still read them.",
    ],
    summary: 'Fotoz (formerly Foto Xplorr) is a local-first gallery and editor. It has no accounts, no analytics and no backend, and the default build has no network permission, so it cannot send your photos anywhere.',
    facts: [
      'The offline build, which is the one published, has the internet and network-state permissions removed from its merged manifest, and the build fails if either returns.',
      'Your photos and videos are read in place. The catalogue (tags, favourites, collections, archive and privacy flags, recognition results) is stored on the phone and can be exported by you, without the photos, to a JSON file.',
      'Recognition of pets, people and documents, and the look-alike search, run on the phone.',
      'Sharing makes a temporary copy with location, device, timestamp and comment metadata removed, and checks the copy before handing it over.',
      "Photos you lock, archive, trash or hide are never offered to other apps that ask to open a photo.",
      "Android's cloud backup of app data is switched off.",
    ],
    optional: [
      'Sync copies photos only to a folder you pick, only when you tap, and never deletes or overwrites there. If that folder belongs to a cloud app, that app uploads the files under its own policy.',
      'The Chroma ID tool uses the camera and torch while it is open. Its pictures are held in memory, erased after the reading, and never saved or sent. Only the colour is kept.',
      'The compass view uses your current location while it is open. Nothing is stored or sent.',
      'The reel maker can lay one sound file you pick under a video. Fotoz has no audio library.',
      'A separate connect build, not published on Google Play, adds bring-your-own-key AI, a model download, a live street map and extra sync targets. Each is off until you switch it on.',
    ],
    perms: [
      'Photos and videos: to show and edit the library, including the Android 14 option to allow only selected items.',
      'Media location: to read the GPS saved inside your own photos for the map.',
      'Approximate and precise location: only for the compass view, while it is open.',
      'Camera: only for the Chroma ID tool, while it is open.',
      'Notifications and foreground service: progress and cancel for a conversion, export or copy that runs in the background.',
      'Run at start-up: so a scheduled organising job survives a restart.',
    ] },

  liftoff: { name: 'Liftoff', kind: 'app', status: 'building',
    summary: 'Liftoff is a launcher. It has no accounts and no analytics. The one thing it sends over the network is the text you type in Radar for web suggestions, which you can turn off. Everything else stays on your phone.',
    facts: [
      'No analytics, crash-reporting or advertising library is in the app, and there are no accounts.',
      'Your home layout, hidden apps, settings, search history and notification rules are stored on your phone. A setup file can be exported and imported by you; it goes only where you save it.',
      'The list of installed apps is read through the system launcher API to show your apps, and is sent nowhere.',
      'Notification content (Comms) and app usage (Recents) are read on the device to build those panels and are never transmitted.',
      'Voice search uses push-to-talk with the on-device speech recogniser, and the voice control appears only where the phone has one (Android 13 and later).',
      'Crash reports stay on the device. You choose whether to copy, save or share one.',
    ],
    optional: [
      'Web suggestions in Radar (on by default; switch off in Ground Control > Radar). While you type in the Web scope, after a short pause, the text goes to your chosen search engine (DuckDuckGo by default) for suggestions. In the Apps scope it goes to Google Play\u2019s suggestion service, and Everything does both unless a contact matched. These services see your IP address and the text. The app sends no identifier, cookie or history. Text shorter than 2 or longer than 100 characters, URLs, email addresses and phone numbers are never sent. With this off, the launcher makes no network requests.',
      'Contacts in Radar appear only if you grant the contacts permission, and are matched on the device.',
      'Files in Radar come only from folders you pick, indexed on the device.',
    ],
    perms: [
      'Installed-app list: to show and launch your apps.',
      'Internet: only for Radar web suggestions.',
      'Microphone: for push-to-talk voice search.',
      'Notification access: for Comms, the notification panel.',
      'Usage access: for Recents and most-used sorting. You grant it in system settings, and it is read-only and stays on the device.',
      'Contacts: optional, for people results in Radar.',
      'Uninstall: lets the system confirmation dialog appear when you remove an app.',
      'Do Not Disturb access, foreground service and notifications: for the optional motion-gesture actions and background service you turn on.',
      'Network and Wi-Fi state: for the connectivity sheet and the network-aware background.',
      'Vibration: for haptic feedback.',
    ] },

  typewright: { name: 'Typewright', kind: 'app', status: 'building',
    summary: 'Typewright asks for no permissions at all and has no telemetry. The fonts you make are yours.',
    facts: [
      'The Android manifest declares no permissions: no internet, no camera, no storage.',
      'There is no telemetry, analytics or phoning home. The only code written to reach a remote host is a stub hosted-build transport with no live endpoint.',
      'Fonts you make are yours. Typewright claims nothing over its output.',
    ] },

  assay: { name: 'Assay', kind: 'app', status: 'building',
    summary: 'Assay inspects an APK you pick, on your phone. It declares no permissions, so it cannot reach the internet, and it does not save reports.',
    facts: [
      'The app declares no permissions at all. Cleartext traffic and backups are turned off.',
      'There is no analytics or telemetry code in the app.',
      'The APK you pick is copied to private cache, read, and deleted. The app gets that one file through the system picker and does not save reports.',
      'The separate runner-side command line tool does use the network: one command calls a MobSF HTTP API you point it at, another pushes to a git remote you name.',
    ] },

  orrery: { name: 'Orrery', kind: 'app', status: 'building',
    summary: 'Orrery has no account and no telemetry code. Your state stays in your browser.',
    facts: [
      'No account, and no telemetry code was found in the source that was read.',
      'Check-ins, sessions and the body map are not sent anywhere.',
    ],
    optional: ['Hosted models and weather are off until you turn them on. A hosted model is marked as watched and you see the exact payload first.', 'If you point it at your own AI endpoint, your text goes there and nowhere else.'] },

  runout: { name: 'Runout', kind: 'app', status: 'soon',
    summary: 'Runout has no accounts, ads or analytics. Your audio is decoded on the phone and never uploaded. The Radio tab connects out only after you open it.',
    facts: [
      'No analytics, ads, accounts or tracking libraries. The only dependencies are the Capacitor packages.',
      'Your audio files are decoded on the phone and are not uploaded.',
      'Your library, mixtapes and favourites are stored on the phone.',
    ],
    optional: ['The Radio tab makes no request until you first open it. Opening it asks radio-browser.info for stations, and playing one connects to that station’s host.'] },

  alloy: { name: 'Alloy (Forge, Slicer and Draft)', kind: 'app', status: 'building',
    summary: 'Forge runs in your browser with no account and no analytics. The Slicer works offline on your phone. Draft is not built yet.',
    facts: [
      'Forge needs no account and no install. The app at forge.asystemofcells.com is a separate deployment of static files with no analytics and no backend.',
      'Models you open in Forge stay in your browser.',
      'Slicer: models are copied into a cache private to the app and slicing runs without a connection. It sends no job to a printer; sending is off until a real-printer test has been run. Its network permissions are for printer traffic on your local network, and cleartext traffic and app backup are off.',
      'Draft: nothing runs yet, so it collects, stores and sends nothing.',
    ],
    optional: ['AI calls go only to the endpoint you configure, with the key you keep in the browser.', 'The optional Alloy Runner receives a design only at the address you typed, after you press Run and confirm.', 'In the Slicer, if you set an HTTPS AI endpoint, a rendered thumbnail and a prompt go to it and nowhere else.'] },

  argonautica: { name: 'Argonautica', kind: 'app', status: 'soon', placeholder: true },
  brwzr: { name: 'Brwzr', kind: 'app', status: 'building', placeholder: true },
  clavis: { name: 'Clavis', kind: 'app', status: 'building', placeholder: true },
  'picture-this': { name: 'Picture This', kind: 'app', status: 'soon', placeholder: true },
  ping: { name: 'Ping', kind: 'app', status: 'building', placeholder: true },
  'youve-got-mail': { name: "You've got Mail", kind: 'app', status: 'building', placeholder: true },
}

// Pages that already exist as hand-written routes or public files.
export const HAS_PRIVACY_PAGE = ['bocal', 'nooz', 'odyssey', 'globe', 'clackpad', 'crocodyl', 'hafx', 'ebbflow']
export const HAS_TERMS_PAGE = ['clackpad']
