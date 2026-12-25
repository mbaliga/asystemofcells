// What each app takes from other people's hands, read in the app's own code. `takes[].state`:
//   in    in the app's current code
//   next  written, on a branch that is not released
//   plan  designed or intended, not written
// `none` says why an app takes nothing. Keep this in step with the app before changing a state.
export const READ_ON = '23 December 2026'

export const STATE = {
  in: { key: 'in', label: 'In the app' },
  next: { key: 'next', label: 'Written, not released' },
  plan: { key: 'plan', label: 'Planned' },
}

export const APPS = [
  { slug: 'clackpad', name: 'Clackpad', what: 'keyboard', page: '/clackpad/', takes: [
    { kind: 'Extensions', state: 'in', file: '.cpx' }, { kind: 'Themes', state: 'in', file: '.json, .cptheme' }, { kind: 'Layouts', state: 'in', file: '.cpkeymap.json' } ] },
  { slug: 'alloy-forge', name: 'Alloy Forge', what: '3D design in the browser', page: '/alloy/', takes: [
    { kind: 'Plugins and extensions', state: 'in', file: '.alloyext' }, { kind: 'Style packs', state: 'in', file: '.alloyext' } ] },
  { slug: 'fonebrew', name: 'Fonebrew', what: 'an agentic IDE on the phone', page: '/fonebrew/', takes: [
    { kind: 'Themes', state: 'next', file: '.theme.json' }, { kind: 'Loops', state: 'next', file: '.floop.json' }, { kind: 'Scripts', state: 'plan' } ] },
  { slug: 'liftoff', name: 'Liftoff', what: 'home screen', page: '/liftoff/', takes: [
    { kind: 'Themes', state: 'in', file: '.liftofftheme' }, { kind: 'Android icon packs', state: 'in' } ] },
  { slug: 'fotoz', name: 'Fotoz', what: 'gallery', page: '/fotoz/', takes: [
    { kind: 'Colours', state: 'in', file: '.json' }, { kind: 'Editor looks', state: 'plan' } ] },
  { slug: 'runout', name: 'Runout', what: 'turntable', page: '/runout/', takes: [ { kind: 'Colours', state: 'in', file: '.json' } ] },
  { slug: 'typewright', name: 'Typewright', what: 'type design', page: '/typewright/', takes: [ { kind: 'Themes', state: 'next', file: '.json' } ] },
  { slug: 'hafx', name: 'HAfx Studio', what: 'haptics', page: '/hafx/', takes: [ { kind: 'Effects', state: 'in', file: '.ahap' } ] },
  { slug: 'nooz', name: 'Nooz', what: 'news reader', page: '/nooz/', takes: [ { kind: 'Feed lists', state: 'in', file: '.opml' } ] },
  { slug: 'asom', name: 'ASOM', what: 'model router', page: '/asom/', takes: [ { kind: 'Apps, over a local API', state: 'in' } ] },
  { slug: 'ebbflow', name: 'Ebbflow', what: 'EEG and rhythm', page: '/ebbflow/', takes: [ { kind: 'Activity from other apps', state: 'next' } ] },
  { slug: 'fylz', name: 'Fylz', what: 'files', page: '/fylz/', takes: [ 
    { kind: 'File viewers, built in from source', state: 'in' }, { kind: 'Colours', state: 'next', file: '.json' } ] },
  { slug: 'brwzr', name: 'Brwzr', what: 'browser', page: '/brwzr/', takes: [ { kind: 'Colours', state: 'next', file: '.json' }, { kind: 'Site styles', state: 'plan' } ] },
  { slug: 'youve-got-mail', name: "You've got Mail", what: 'mail', page: '/mail/', takes: [ { kind: 'Colours', state: 'next', file: '.json' }, { kind: 'Rules', state: 'plan' } ] },
  { slug: 'orrery', name: 'Orrery', what: 'project view', takes: [ { kind: 'Themes', state: 'plan' } ] },
  { slug: 'clavis', name: 'Clavis', what: 'languages', none: 'Language packs ship inside the app.' },
  { slug: 'assay', name: 'Assay', what: 'code audit', none: 'Its rules ship with the app, from its open source.' },
  { slug: 'ping', name: 'Ping', what: 'support', none: 'You connect accounts to it. There are no add-ons.' },
  { slug: 'crocodyl', name: 'Crocodyl', what: 'archery', none: 'Each sport is built into the app.' },
  { slug: 'bocal', name: 'Bocal', what: 'woodwind practice', none: 'It has no internet permission and imports nothing.' },
  { slug: 'picture-this', name: 'Picture This', what: 'camera', none: 'Early days. Nothing to import yet.' },
  { slug: 'animalcules', name: 'Animalcules', what: 'live wallpaper', none: 'Finished artwork.' },
  { slug: 'odyssey', name: 'Odyssey', what: 'live wallpaper', none: 'Finished artwork.' },
  { slug: 'argonautica', name: 'Argonautica', what: 'live wallpaper', none: 'Finished artwork.' },
]
