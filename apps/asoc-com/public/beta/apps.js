/* Which apps people can test today. The one list: the beta page reads it, and any other page may load it for a "Join the beta" link.
   Turn something on here only after a tester's own account has opened it:
     group.open  the group's page shows "Join group" to someone who isn't a member
     app.ready   the app's test page and its Play page both open for a member of the group
   app.via  'group' = closed test, the group comes first.  'open' = open test, anyone can join straight from Play. */
window.ASOC_BETA = {
  group: { open: false, url: 'https://groups.google.com/g/asoctesters' },
  apps: [
    { slug: 'liftoff', name: 'Liftoff', id: 'com.asoc.liftoff', via: 'group', ready: false, line: 'A home screen with every app on a wheel under your thumb.', needs: 'Android 12 or later' },
    { slug: 'bocal', name: 'Bocal', id: 'com.asoc.bocal', via: 'group', ready: false, line: 'A tuner, a metronome and fingerings, for wind players.', needs: 'Android 8 or later' },
    { slug: 'nooz', name: 'Nooz', id: 'dev.asystemofcells.nooz', via: 'group', ready: false, line: 'News from only the sources you chose.', needs: 'Android 12 or later' }
  ]
};
