---
headline: "Alloy is three tools on one shared core for making small physical things: draw it, forge it, slice it."
lede: "Forge runs in the browser today. The Slicer is an Android app that is not qualified to print. Draft is not started."
features:
  - title: "Alloy Forge"
    body: "Parametric 3D CAD for electronics enclosures and small products. It runs in a web browser at forge.asystemofcells.com, with no install and no account. A working beta."
    status: partial
  - title: "Alloy Slicer"
    body: "A slicer for the Bambu Lab A1 mini, built as an Android app. It can slice and export a .gcode.3mf. It is not qualified to print, and there is no release yet."
    status: partial
  - title: "Alloy Draft"
    body: "Precision 2D drafting in the browser, and the sketcher Forge would extrude from. Not started: there is a written spec and no code."
    status: planned
  - title: "Or have it printed here"
    body: "Alloy prints puts a model on a plate in your browser and gives an estimate of weight and time. A print is made on one Bambu Lab A1 mini and sent to you. Ordering goes through the counter, which is not running yet."
    status: partial
neverHappens:
  - "Forge needs no account, and the app at forge.asystemofcells.com has no analytics."
  - "The Slicer sends no job to a printer. Sending is off until a real-printer test has been run."
  - "Models you open in Forge stay in your browser. Nothing leaves it except a call to the model endpoint you set, and a design sent to a Runner you run yourself, after you confirm."
openSource:
  isOpen: false
  licence: "Source-available (PolyForm Noncommercial 1.0.0 for the repository root and Forge; GNU AGPL-3.0 for the Slicer in android/)"
  repo: "mbaliga/Alloy"
  note: "Free for noncommercial use. Companies need a commercial licence from the copyright holder. The Slicer is open source under AGPL-3.0 because it links AGPL engine code."
faq:
  - q: "Which one should I start with?"
    a: "Forge, if you want to make an enclosure now: it runs in the browser. The Slicer cannot be installed yet and Draft is not built. If you only need a part made, use Alloy prints."
  - q: "Is it one app?"
    a: "No. It is three tools. The plan is one shared core under them: a typed design document, a geometry kernel interface and an extension system. Today that code lives in Forge. The shared packages have not been split out, and the Slicer, which is Java and native code, shares ideas and constants with Forge, not code."
  - q: "Where did the old Alloy page go?"
    a: "It described the Slicer. That page is now at /alloy/slicer/. This page is the family."
ownerNotes:
  - "The family page. Facts from mbaliga/Alloy main: docs/ALLOY_FAMILY.md, docs/FORGE_ROADMAP.md, docs/SLICER_ROADMAP.md, docs/DRAFT_SPEC.md."
  - "Statuses: Forge beta (ALLOY_FAMILY.md says working beta), Slicer building (nothing installable), Draft soon (the nearest roster word; there is a spec and no code, and the page says so)."
  - "The page body below the rows is the where-it-runs list with the four links. Keep it in step with the roster entries."
---

**Where each one runs**

- **Alloy Forge.** A web app at [forge.asystemofcells.com](https://forge.asystemofcells.com). Beta. [About Forge](/alloy/forge/).
- **Alloy Slicer.** An Android app. Being built, not qualified to print. [About the Slicer](/alloy/slicer/).
- **Alloy Draft.** A web app, planned. Not started. [About Draft](/alloy/draft/).
- **Alloy prints.** Not an app: a print service. [Or have it printed here](/prints/).

The chain they are planned around is Draft to sketch, Forge to make a checked solid, and the Slicer to turn it into a print file.
