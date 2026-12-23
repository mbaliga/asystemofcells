const SAX_KEYS = [
  { id: "octave", short: "Oct", name: "Octave lever", hand: "Left", finger: "Thumb", position: [-0.16, 1.82, -0.43], side: "back" },
  /**
   * The baritone's low A key -- a second left-thumb lever, below the thumb
   * rest, that only baritone saxophones have (see the `bari-sax`-scoped a3
   * fingering below). Bocal's 3D model is an alto, which has no such key, so
   * this position is an approximate placement for the 2D chart only; the sax
   * lab must filter it out of the 3D marker set (SaxophoneLab.tsx does).
   */
  { id: "lowA", short: "A", name: "Low A key (baritone only)", hand: "Left", finger: "Thumb", position: [-0.16, 1.6, -0.43], side: "back" },
  { id: "frontF", short: "F\u2191", name: "Front F touch", hand: "Left", finger: "Index", position: [-0.27, 2.4, 0.4], side: "left" },
  { id: "lh1", short: "1", name: "B pearl", hand: "Left", finger: "Index", position: [-0.19, 2.08, 0.45] },
  { id: "bis", short: "Bis", name: "Bis B\u266D pearl", hand: "Left", finger: "Index edge", position: [0.15, 1.82, 0.46], side: "right" },
  { id: "lh2", short: "2", name: "A pearl", hand: "Left", finger: "Middle", position: [-0.18, 1.47, 0.47] },
  { id: "lh3", short: "3", name: "G pearl", hand: "Left", finger: "Ring", position: [-0.16, 0.84, 0.48] },
  { id: "palmD", short: "D", name: "High D palm touch", hand: "Left", finger: "Palm", position: [-0.48, 2.18, 0.07], side: "left" },
  { id: "palmEb", short: "E\u266D", name: "High E\u266D palm touch", hand: "Left", finger: "Palm", position: [-0.53, 1.68, 0.06], side: "left" },
  { id: "palmF", short: "F", name: "High F palm touch", hand: "Left", finger: "Palm", position: [-0.54, 1.18, 0.05], side: "left" },
  { id: "gsharp", short: "G\u266F", name: "G\u266F touch", hand: "Left", finger: "Pinky", position: [-0.56, 0.42, 0.24], side: "left" },
  { id: "lowCsharp", short: "C\u266F", name: "Low C\u266F roller", hand: "Left", finger: "Pinky", position: [-0.64, 0.12, 0.2], side: "left" },
  { id: "lowB", short: "B", name: "Low B roller", hand: "Left", finger: "Pinky", position: [-0.66, -0.2, 0.17], side: "left" },
  { id: "lowBb", short: "B\u266D", name: "Low B\u266D touch", hand: "Left", finger: "Pinky", position: [-0.61, -0.52, 0.13], side: "left" },
  { id: "rh1", short: "1", name: "F pearl", hand: "Right", finger: "Index", position: [0.2, 0.18, 0.48] },
  { id: "rh2", short: "2", name: "E pearl", hand: "Right", finger: "Middle", position: [0.2, -0.46, 0.49] },
  { id: "rh3", short: "3", name: "D pearl", hand: "Right", finger: "Ring", position: [0.2, -1.09, 0.5] },
  { id: "sideC", short: "C", name: "Side C touch", hand: "Right", finger: "Index side", position: [0.57, 0.48, 0.2], side: "right" },
  { id: "sideBb", short: "B\u266D", name: "Side B\u266D touch", hand: "Right", finger: "Index side", position: [0.59, 0.04, 0.18], side: "right" },
  { id: "highFsharp", short: "F\u266F\u2191", name: "High F\u266F touch", hand: "Right", finger: "Middle-side reach", position: [0.61, -0.66, 0.15], side: "right" },
  { id: "altFsharp", short: "F\u266F", name: "Alternate / fork F\u266F touch", hand: "Right", finger: "Ring-side reach", position: [0.57, -1.29, 0.16], side: "right" },
  { id: "sideE", short: "E\u2191", name: "High E side touch", hand: "Right", finger: "Index side", position: [0.54, 0.91, 0.16], side: "right" },
  { id: "lowC", short: "C", name: "Low C roller", hand: "Right", finger: "Pinky", position: [0.57, -1.42, 0.23], side: "right" },
  { id: "lowEb", short: "E\u266D", name: "Low E\u266D roller", hand: "Right", finger: "Pinky", position: [0.6, -1.74, 0.18], side: "right" }
];
const SAX_MECHANICS = {
  octave: {
    cupMotion: "opens",
    linkedPads: [
      { name: "Neck octave vent", motion: "opens", condition: "A and above" },
      { name: "Body octave vent", motion: "opens", condition: "G\u266F and below" }
    ],
    explanation: "The thumb lever drives an automatic rocker. The fingering selects which of the two octave vents opens; the player still presses one lever."
  },
  lowA: {
    cupMotion: "closes",
    linkedPads: [{ name: "Low A bell pad", motion: "closes", condition: "baritone only" }],
    explanation: "A second left-thumb lever below the thumb rest, found only on baritones, that closes the extra bell joint added to reach written A3."
  },
  frontF: {
    cupMotion: "opens",
    linkedPads: [
      { name: "Front F vent", motion: "opens" },
      { name: "B tone-hole pad", motion: "closes" }
    ],
    coupledCupIds: ["lh1"],
    explanation: "The front F touch vents the upper tube while its linkage also brings the B pad into the required state. The B pearl is not a second fingertip target."
  },
  lh1: { cupMotion: "closes", linkedPads: [{ name: "B tone-hole pad", motion: "closes" }], explanation: "The left index pearl closes the B pad." },
  bis: { cupMotion: "closes", linkedPads: [{ name: "Bis B\u266D pad", motion: "closes" }], explanation: "The index finger rolls onto the small bis pearl to close the auxiliary B\u266D pad." },
  lh2: { cupMotion: "closes", linkedPads: [{ name: "A tone-hole pad", motion: "closes" }], explanation: "The left middle-finger pearl closes the A pad." },
  lh3: { cupMotion: "closes", linkedPads: [{ name: "G tone-hole pad", motion: "closes" }], explanation: "The left ring-finger pearl closes the G pad and participates in the automatic octave changeover." },
  palmD: { cupMotion: "opens", linkedPads: [{ name: "High D vent pad", motion: "opens" }], explanation: "The first left-palm touch opens the high D vent." },
  palmEb: { cupMotion: "opens", linkedPads: [{ name: "High E\u266D vent pad", motion: "opens" }], explanation: "The second left-palm touch opens the high E\u266D vent." },
  palmF: { cupMotion: "opens", linkedPads: [{ name: "High F vent pad", motion: "opens" }], explanation: "The upper left-palm touch opens the high F vent." },
  gsharp: { cupMotion: "opens", linkedPads: [{ name: "Normally closed G\u266F pad", motion: "opens" }], explanation: "The left-pinky touch opens the normally closed G\u266F pad." },
  lowCsharp: { cupMotion: "opens", linkedPads: [{ name: "Normally closed low C\u266F pad", motion: "opens" }], explanation: "The left-pinky C\u266F touch opens the normally closed low C\u266F pad; its table is mechanically linked to the low-note cluster." },
  lowB: {
    cupMotion: "closes",
    linkedPads: [
      { name: "Low C pad", motion: "closes" },
      { name: "Low B bell pad", motion: "closes" }
    ],
    coupledCupIds: ["lowC"],
    explanation: "The left-pinky low-B table closes both the low-C pad and the low-B bell pad through the long lower-stack linkage."
  },
  lowBb: {
    cupMotion: "closes",
    linkedPads: [
      { name: "Low C pad", motion: "closes" },
      { name: "Low B bell pad", motion: "closes" },
      { name: "Low B\u266D bell pad", motion: "closes" }
    ],
    coupledCupIds: ["lowC", "lowB"],
    explanation: "The outer left-pinky touch carries the lower stack with it: low C, low B and the large low B\u266D bell pad all close."
  },
  rh1: { cupMotion: "closes", linkedPads: [{ name: "F tone-hole pad", motion: "closes" }], explanation: "The right index pearl closes the F pad." },
  rh2: { cupMotion: "closes", linkedPads: [{ name: "E tone-hole pad", motion: "closes" }], explanation: "The right middle-finger pearl closes the E pad." },
  rh3: { cupMotion: "closes", linkedPads: [{ name: "D tone-hole pad", motion: "closes" }], explanation: "The right ring-finger pearl closes the D pad." },
  sideC: { cupMotion: "opens", linkedPads: [{ name: "Side C vent pad", motion: "opens" }], explanation: "The right index side touch opens the auxiliary C vent for the side-C fingering or trill." },
  sideBb: { cupMotion: "opens", linkedPads: [{ name: "Side B\u266D vent pad", motion: "opens" }], explanation: "The right index side touch opens the auxiliary B\u266D vent." },
  altFsharp: { cupMotion: "opens", linkedPads: [{ name: "Alternate / fork F\u266F vent pad", motion: "opens" }], explanation: "This lower side touch opens the alternate F\u266F vent. It is used with the right-index F pearl; it is not the separate high-F\u266F key." },
  highFsharp: { cupMotion: "opens", linkedPads: [{ name: "High F\u266F vent pad", motion: "opens" }], explanation: "The keyed high-F\u266F touch opens its dedicated vent. It is a different control from the alternate first/second-octave F\u266F touch." },
  sideE: { cupMotion: "opens", linkedPads: [{ name: "High E vent pad", motion: "opens" }], explanation: "The upper right-hand side touch opens the high-E vent used in the palm E, F and F\u266F routes." },
  lowC: { cupMotion: "closes", linkedPads: [{ name: "Low C pad", motion: "closes" }], explanation: "The right-pinky touch closes the low C pad." },
  lowEb: { cupMotion: "opens", linkedPads: [{ name: "Normally closed low E\u266D pad", motion: "opens" }], explanation: "The right-pinky E\u266D touch opens its normally closed vent, raising low D by a semitone." }
};
const baseSix = ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3"];
const oct = (keys) => ["octave", ...keys];
const SAXOPHONE_FINGERINGS = [
  {
    id: "a3",
    note: "A",
    octave: 3,
    midi: 57,
    keys: [...baseSix, "lowC", "lowA"],
    level: "Low",
    instrument: ["bari-sax"],
    hint: "Finger low C (all six main keys plus the right-pinky low C key), then press the left-thumb low A key below the thumb rest."
  },
  { id: "bb3", note: "B\u266D", octave: 3, midi: 58, keys: [...baseSix, "lowBb"], level: "Low", hint: "All six main fingers, then roll the left pinky to low B\u266D." },
  { id: "b3", note: "B", octave: 3, midi: 59, keys: [...baseSix, "lowB"], level: "Low", hint: "All six main fingers with the left-pinky low B key." },
  {
    id: "c4",
    note: "C",
    octave: 4,
    midi: 60,
    keys: [...baseSix, "lowC"],
    level: "Low",
    hint: "All six main fingers with the right-pinky low C key.",
    trills: [{
      from: "c4",
      to: "d4",
      keys: ["lowC"],
      hint: "Keep all six main pearls down and trill by tapping the right-pinky low C key on and off.",
      review: "unverified"
    }]
  },
  { id: "cs4", note: "C\u266F", octave: 4, midi: 61, keys: [...baseSix, "lowCsharp"], level: "Low", hint: "All six main fingers with the left-pinky low C\u266F key." },
  { id: "d4", note: "D", octave: 4, midi: 62, keys: baseSix, level: "Low", hint: "Close the six main pearl keys. Keep both pinkies relaxed." },
  { id: "eb4", note: "E\u266D", octave: 4, midi: 63, keys: [...baseSix, "lowEb"], level: "Low", hint: "Six main keys plus the right-pinky E\u266D key." },
  { id: "e4", note: "E", octave: 4, midi: 64, keys: ["lh1", "lh2", "lh3", "rh1", "rh2"], level: "Middle", hint: "Lift the right ring finger; keep the other five main keys closed." },
  {
    id: "f4",
    note: "F",
    octave: 4,
    midi: 65,
    keys: ["lh1", "lh2", "lh3", "rh1"],
    level: "Middle",
    hint: "Left hand down, plus the right index finger.",
    trills: [{
      from: "f4",
      to: "g4",
      keys: ["rh1"],
      hint: "Keep the left-hand stack (B, A, G) down and trill by lifting and dropping the right index F pearl.",
      review: "unverified"
    }]
  },
  {
    id: "fs4",
    note: "F\u266F",
    octave: 4,
    midi: 66,
    keys: ["lh1", "lh2", "lh3", "rh2"],
    level: "Middle",
    primaryLabel: "Regular F\u266F",
    hint: "Left hand down, plus the right middle finger.",
    alternates: [{
      id: "fork-fs4",
      label: "Alternate / fork F\u266F",
      keys: ["lh1", "lh2", "lh3", "rh1", "altFsharp"],
      hint: "Keep the left-hand stack and right-index F pearl down, then add the separate alternate F\u266F touch.",
      useWhen: "Useful for F\u2013F\u266F trills and some chromatic passages; check pitch and feel on your own instrument."
    }]
  },
  { id: "g4", note: "G", octave: 4, midi: 67, keys: ["lh1", "lh2", "lh3"], level: "Middle", hint: "Only the three left-hand main keys." },
  { id: "gs4", note: "A\u266D", octave: 4, midi: 68, keys: ["lh1", "lh2", "lh3", "gsharp"], level: "Middle", hint: "Finger G and add the left-pinky G\u266F key." },
  { id: "a4", note: "A", octave: 4, midi: 69, keys: ["lh1", "lh2"], level: "Middle", hint: "Left index and middle fingers. Keep the ring finger hovering close." },
  {
    id: "bb4",
    note: "B\u266D",
    octave: 4,
    midi: 70,
    keys: ["lh1", "bis"],
    level: "Middle",
    primaryLabel: "Bis B\u266D",
    hint: "Use the left index to cover B and the small bis key together.",
    alternates: [
      {
        id: "side-bb4",
        label: "Side B\u266D",
        keys: ["lh1", "sideBb"],
        hint: "Hold the B pearl with the left index and open the side B\u266D vent with the right index side.",
        useWhen: "Often cleaner beside B natural or in B\u2013B\u266D trills; bis is usually the default for scale passages."
      },
      {
        id: "long-bb4",
        label: "Long B\u266D (1+1)",
        keys: ["lh1", "rh1"],
        hint: "Hold the B pearl with the left index and add the right index F pearl instead of bis or side.",
        useWhen: "Published as a third option, sometimes used approaching from low F or in specific chromatic runs; bis is still the usual default.",
        review: "unverified"
      }
    ]
  },
  {
    id: "b4",
    note: "B",
    octave: 4,
    midi: 71,
    keys: ["lh1"],
    level: "Middle",
    hint: "Left index finger only.",
    trills: [{
      from: "b4",
      to: "c5",
      keys: ["sideC"],
      hint: "Hold the B fingering with the left index down and trill by tapping the side C key with the right index side.",
      review: "unverified"
    }]
  },
  {
    id: "c5",
    note: "C",
    octave: 5,
    midi: 72,
    keys: ["lh2"],
    level: "Middle",
    primaryLabel: "Regular C",
    hint: "Left middle finger only; the index finger floats above B.",
    alternates: [{
      id: "side-c5",
      label: "Side C",
      keys: ["lh1", "sideC"],
      hint: "Hold B with the left index and open the side C vent with the right index side.",
      useWhen: "Useful for B\u2013C trills and for matching colour or intonation in slower passages."
    }]
  },
  { id: "cs5", note: "C\u266F", octave: 5, midi: 73, keys: [], level: "Middle", hint: "Open fingering. Keep every finger curved and close to its key." },
  { id: "d5", note: "D", octave: 5, midi: 74, keys: oct(baseSix), level: "Upper", hint: "Six main fingers plus the left-thumb octave key." },
  { id: "eb5", note: "E\u266D", octave: 5, midi: 75, keys: oct([...baseSix, "lowEb"]), level: "Upper", hint: "Upper D fingering plus the right-pinky E\u266D key." },
  { id: "e5", note: "E", octave: 5, midi: 76, keys: oct(["lh1", "lh2", "lh3", "rh1", "rh2"]), level: "Upper", hint: "Octave key with the five main fingers used for middle E." },
  { id: "f5", note: "F", octave: 5, midi: 77, keys: oct(["lh1", "lh2", "lh3", "rh1"]), level: "Upper", hint: "Octave key, left hand down, right index." },
  {
    id: "fs5",
    note: "F\u266F",
    octave: 5,
    midi: 78,
    keys: oct(["lh1", "lh2", "lh3", "rh2"]),
    level: "Upper",
    primaryLabel: "Regular F\u266F",
    hint: "Octave key, left hand down, right middle.",
    alternates: [{
      id: "fork-fs5",
      label: "Alternate / fork F\u266F",
      keys: oct(["lh1", "lh2", "lh3", "rh1", "altFsharp"]),
      hint: "Keep the octave, left-hand stack and right-index F pearl down, then add the alternate F\u266F touch.",
      useWhen: "Useful for F\u2013F\u266F trills and selected chromatic connections."
    }]
  },
  { id: "g5", note: "G", octave: 5, midi: 79, keys: oct(["lh1", "lh2", "lh3"]), level: "Upper", hint: "Octave key plus the three left-hand main keys." },
  { id: "gs5", note: "A\u266D", octave: 5, midi: 80, keys: oct(["lh1", "lh2", "lh3", "gsharp"]), level: "Upper", hint: "Upper G with the left-pinky G\u266F key." },
  { id: "a5", note: "A", octave: 5, midi: 81, keys: oct(["lh1", "lh2"]), level: "Upper", hint: "Octave key with left index and middle fingers." },
  {
    id: "bb5",
    note: "B\u266D",
    octave: 5,
    midi: 82,
    keys: oct(["lh1", "bis"]),
    level: "Upper",
    primaryLabel: "Bis B\u266D",
    hint: "Octave key with the B and bis keys under the left index.",
    alternates: [
      {
        id: "side-bb5",
        label: "Side B\u266D",
        keys: oct(["lh1", "sideBb"]),
        hint: "Add the octave lever to the B-plus-side-B\u266D fingering.",
        useWhen: "Often cleaner beside upper B natural or for a B\u2013B\u266D trill."
      },
      {
        id: "long-bb5",
        label: "Long B\u266D (1+1)",
        keys: oct(["lh1", "rh1"]),
        hint: "Add the octave lever to the B-plus-right-index (long B\u266D) fingering.",
        useWhen: "Published as a third option; bis is still the usual default for scale passages.",
        review: "unverified"
      }
    ]
  },
  { id: "b5", note: "B", octave: 5, midi: 83, keys: oct(["lh1"]), level: "Upper", hint: "Octave key and left index finger." },
  {
    id: "c6",
    note: "C",
    octave: 6,
    midi: 84,
    keys: oct(["lh2"]),
    level: "Upper",
    primaryLabel: "Regular C",
    hint: "Octave key and left middle finger.",
    alternates: [{
      id: "side-c6",
      label: "Side C",
      keys: oct(["lh1", "sideC"]),
      hint: "Hold the octave and B controls, then open the side C vent.",
      useWhen: "Useful for B\u2013C trills and selected colour or intonation choices."
    }]
  },
  { id: "cs6", note: "C\u266F", octave: 6, midi: 85, keys: ["octave"], level: "Upper", hint: "Octave key only; keep the main stack open and relaxed." },
  { id: "d6", note: "D", octave: 6, midi: 86, keys: ["octave", "palmD"], level: "Upper", hint: "Octave key plus the first left-hand palm key." },
  { id: "eb6", note: "E\u266D", octave: 6, midi: 87, keys: ["octave", "palmD", "palmEb"], level: "Upper", hint: "Octave key plus the first two left-hand palm keys." },
  {
    id: "e6",
    note: "E",
    octave: 6,
    midi: 88,
    keys: ["octave", "palmD", "palmEb", "sideE"],
    level: "Upper",
    primaryLabel: "Palm E",
    hint: "Octave and D/E\u266D palm keys, then add the upper right-hand side key.",
    alternates: [{
      id: "front-e6",
      label: "Front E",
      keys: ["octave", "frontF", "lh2", "lh3"],
      hint: "Press octave, front F, A and G touch-pieces. The front-F linkage supplies the B-pad state without a fingertip on the B pearl.",
      useWhen: "A useful bridge from A or C into the upper register and toward altissimo; voicing and intonation need practice."
    }]
  },
  {
    id: "f6",
    note: "F",
    octave: 6,
    midi: 89,
    keys: ["octave", "palmD", "palmEb", "palmF", "sideE"],
    level: "Upper",
    primaryLabel: "Palm F",
    hint: "Octave, all three left-hand palm keys and the upper right-hand E side touch.",
    alternates: [{
      id: "front-f6",
      label: "Front F",
      keys: ["octave", "frontF", "lh2"],
      hint: "Press octave, front F and the A pearl. The front-F linkage closes the required B pad automatically.",
      useWhen: "Useful for leaps and as a bridge to front-fingering altissimo; expect a different colour from palm F."
    }]
  },
  {
    id: "fs6",
    note: "F\u266F",
    octave: 6,
    midi: 90,
    keys: ["octave", "frontF", "lh2", "highFsharp"],
    level: "Upper",
    primaryLabel: "Front F + high F\u266F",
    hint: "Build front F with the A pearl, then add the separate keyed high-F\u266F touch.",
    alternates: [{
      id: "palm-fs6",
      label: "Palm route",
      keys: ["octave", "palmD", "palmEb", "palmF", "sideE", "highFsharp"],
      hint: "Use the complete palm-F fingering, including the upper E side touch, and add the keyed high-F\u266F touch.",
      useWhen: "Useful when approaching from palm D, E\u266D, E or F; compare response and pitch with the front route."
    }]
  },
  /**
   * Altissimo (written G6 through C7). Altissimo is fundamentally different
   * from everything above: every fingering here shifts with the horn,
   * mouthpiece, reed and player, and published charts routinely disagree on
   * the "best" option for a given note. So, unlike the rest of this file:
   *   - every entry carries level: "Altissimo", which SaxFingeringLab keeps
   *     out of Challenge mode's default question pool (see SaxophoneLab.tsx);
   *   - each note lists 2-3 widely published options rather than one
   *     "correct" answer, because no single fingering is right for every
   *     setup;
   *   - every entry and alternate here carries review: "unverified" --
   *     nobody who teaches saxophone has checked these for Bocal, which the
   *     lab surfaces as a badge next to the fingering.
   *
   * Sources cross-checked for every fingering below (both consulted 2026-09-02):
   *   1. The Woodwind Fingering Guide's "Lower Altissimo" (F#6-A6) and
   *      "Middle Altissimo" (Bb6-C#7) charts:
   *      https://www.wfg.woodwind.org/sax/sax_alt_4.html
   *      https://www.wfg.woodwind.org/sax/sax_alt_5.html
   *      An aggregator of fingerings drawn from published altissimo methods
   *      (Rascher- and Rousseau-style), some entries annotated by which
   *      saxophone they suit best -- those annotations are kept in `useWhen`
   *      below where they exist (e.g. "for alto", "for tenor").
   *   2. The front-F and palm-key "overtone" fingering families used as the
   *      standard entry-level teaching approach to altissimo, as described
   *      in method-literature summaries at saxteacheruk.com and bettersax.com
   *      (both consulted the same date).
   * Every option below appears in source (1) and matches the general
   * fingering family described in source (2); options that could not be
   * cross-checked this way were left out rather than guessed. None of the
   * key combinations below duplicate a standard-range fingering above --
   * two different notes sharing one exact key combination would break the
   * lab's key-to-note matching in Learn mode.
   */
  {
    id: "g6",
    note: "G",
    octave: 6,
    midi: 91,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "frontF"],
    primaryLabel: "Front F",
    hint: "Octave key and the front F touch alone -- the simplest published starting point for altissimo G.",
    alternates: [
      {
        id: "g6-frontF-f",
        label: "Front F + right F",
        keys: ["octave", "frontF", "rh1"],
        hint: "Add the right index F pearl to the front-F fingering for a steadier core.",
        useWhen: "A common addition when the plain front-F version feels thin or hard to center.",
        review: "unverified"
      },
      {
        id: "g6-frontF-sideBb",
        label: "Front F + side B\u266D",
        keys: ["octave", "frontF", "sideBb"],
        hint: "Add the side B\u266D vent to the front-F fingering.",
        useWhen: "A published pitch/response adjustment; try it if the plain front-F version is flat or unstable.",
        review: "unverified"
      }
    ]
  },
  {
    id: "gs6",
    note: "A\u266D",
    octave: 6,
    midi: 92,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh1", "lh3"],
    primaryLabel: "Cross fingering",
    hint: "Octave key with the left index and ring finger, middle finger lifted -- a cross-fingering rather than a palm or front-F route.",
    alternates: [
      {
        id: "gs6-frontF-sideE",
        label: "Front F + side E",
        keys: ["octave", "frontF", "sideE"],
        hint: "Front F touch plus the upper right-hand side E key.",
        useWhen: "A front-F-family option for players already using front F through this part of the range.",
        review: "unverified"
      },
      {
        id: "gs6-cross-sideC",
        label: "Left cross + side C + F",
        keys: ["octave", "lh1", "sideC", "rh1"],
        hint: "Left index and right index F pearl down, plus the side C vent open.",
        useWhen: "An alternative when the plain cross fingering is unstable; adds venting from the side C key.",
        review: "unverified"
      }
    ]
  },
  {
    id: "a6",
    note: "A",
    octave: 6,
    midi: 93,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh2", "lh3"],
    primaryLabel: "Core altissimo A",
    hint: "Octave key with the left middle and ring fingers only.",
    alternates: [
      {
        id: "a6-sideC",
        label: "+ side C",
        keys: ["octave", "lh2", "lh3", "sideC"],
        hint: "Add the side C vent to the core A6 fingering.",
        useWhen: "A published stabilizing addition; try it if the plain fingering is unfocused.",
        review: "unverified"
      },
      {
        id: "a6-gsharp",
        label: "+ G\u266F",
        keys: ["octave", "lh2", "lh3", "gsharp"],
        hint: "Add the left-pinky G\u266F key to the core A6 fingering.",
        useWhen: "Published for baritone specifically, but worth trying as a general option on any horn.",
        review: "unverified"
      }
    ]
  },
  {
    id: "bb6",
    note: "B\u266D",
    octave: 6,
    midi: 94,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh3", "sideC"],
    primaryLabel: "Ring finger + side C",
    hint: "Octave key, left ring finger, and the side C vent.",
    alternates: [
      {
        id: "bb6-palmD",
        label: "Palm D + ring stack",
        keys: ["octave", "palmD", "lh2", "lh3"],
        hint: "Palm D key with the left middle and ring fingers, no right hand.",
        useWhen: "Published as working on alto and tenor with no right-hand fingers.",
        review: "unverified"
      },
      {
        id: "bb6-ring-f",
        label: "Ring stack + F",
        keys: ["octave", "lh2", "lh3", "rh1"],
        hint: "Left middle and ring fingers plus the right index F pearl.",
        useWhen: "An alternative when the side-C version does not speak cleanly.",
        review: "unverified"
      }
    ]
  },
  {
    id: "b6",
    note: "B",
    octave: 6,
    midi: 95,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "palmD", "lh3", "rh1", "rh2"],
    primaryLabel: "Palm D + ring finger + right hand",
    hint: "Palm D key with the left ring finger, right index and right middle fingers.",
    alternates: [
      {
        id: "b6-alto-tenor",
        label: "Ring + F, both hands (alto and tenor)",
        keys: ["octave", "lh1", "lh3", "rh1", "rh3"],
        hint: "Left index and ring fingers with the right index and ring fingers, no palm keys.",
        useWhen: "Published for both alto and tenor as a palm-key-free alternative.",
        review: "unverified"
      },
      {
        id: "b6-tenor-full",
        label: "Palm D + ring + full right hand + side C (tenor)",
        keys: ["octave", "palmD", "lh3", "sideC", "rh1", "rh2", "rh3"],
        hint: "Palm D and left ring finger, all three right-hand fingers, plus the side C vent.",
        useWhen: "Published specifically as speaking more easily on tenor.",
        review: "unverified"
      }
    ]
  },
  {
    id: "c7",
    note: "C",
    octave: 7,
    midi: 96,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "palmD", "palmEb", "sideC", "sideBb"],
    primaryLabel: "Palm D/E\u266D + side C/B\u266D",
    hint: "Palm D and E\u266D keys with both the side C and side B\u266D vents open.",
    alternates: [
      {
        id: "c7-full-palm",
        label: "Palm D/E\u266D + ring finger",
        keys: ["octave", "palmD", "palmEb", "lh3"],
        hint: "Palm D and E\u266D keys plus the left ring finger, no right hand.",
        useWhen: "Published as an alternative that avoids right-hand keys entirely.",
        review: "unverified"
      },
      {
        id: "c7-palm-gsharp",
        label: "Palm D/E\u266D + G\u266F",
        keys: ["octave", "palmD", "palmEb", "gsharp"],
        hint: "Palm D and E\u266D keys plus the left-pinky G\u266F key.",
        useWhen: "A published variant that swaps the right-hand side keys for the G\u266F pinky key.",
        review: "unverified"
      }
    ]
  }
];
const ALTO_FINGERINGS = SAXOPHONE_FINGERINGS;
function writtenToConcert(midi, writtenOffset) {
  return midi - writtenOffset;
}
function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}
const NAMES = ["C", "C\u266F", "D", "E\u266D", "E", "F", "F\u266F", "G", "A\u266D", "A", "B\u266D", "B"];
function midiToName(midi) {
  return `${NAMES[(midi % 12 + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}
export {
  ALTO_FINGERINGS,
  SAXOPHONE_FINGERINGS,
  SAX_KEYS,
  SAX_MECHANICS,
  midiToFrequency,
  midiToName,
  writtenToConcert
};
