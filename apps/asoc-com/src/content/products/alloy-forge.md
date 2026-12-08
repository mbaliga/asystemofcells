---
headline: "Alloy Forge builds a parametric enclosure in your browser, checks it with plain code, and lets a model propose changes that you approve."
lede: "It is a working beta. It opens in a browser with no install and no account. Every analysis result is an estimate, and parts of the roadmap are not built. Each row below says which."
features:
  - title: "A typed design document, with locks and undo"
    body: "Named parameters and expressions drive an ordered feature tree. Every change, yours or a model's, is a typed op that is validated, built and undoable in one step. Locks on features, parameters and bodies are enforced in the ops layer, so neither the gizmo nor the AI can change a locked item."
    status: shipped
  - title: "Two kernels: Manifold meshes and Open Cascade in the browser"
    body: "Manifold is the default: fast, watertight meshes. The Open Cascade B-rep kernel runs in a Web Worker and loads on first use, a download of about 22 MB that is cached. It builds the classic primitives, but not the mesh-only features (import, shear, twist, taper, bend, scale), which stay on Manifold. Fillet, chamfer, shell and loft exist as helpers behind the enclosure feature, not yet as features you apply to an edge you pick."
    status: partial
  - title: "PCB enclosure template and STEP assembly tagging"
    body: "Template, then PCB enclosure, opens an invented demo board with a generated enclosure in three styles. You can import the STEP of an assembled board, tag each solid as board, component, keep-out or keep original, and generate keep-outs from their boxes. Tagged parts become axis-aligned boxes, the assembly must first be oriented to the template frame, and one template exists, not five."
    status: partial
    image: alloyforge.enclosure.desktop.dark
  - title: "Checks and a scorecard"
    body: "On the Open Cascade kernel the checks are exact: keep-outs against the shell, wall from each part to the outer skin, a clear beam path for an emitter, exposed contacts, switch travel, the rear insertion sweep and the build volume of an A1 mini (a 180 mm cube by default). Mass, envelope and overhang share are reported; overhang is approximate. On Manifold the checks are mesh estimates. A wall thickness map, fastener and boss rules, bridging and the moulding pack are not built."
    status: partial
  - title: "The design loop: a model proposes, Forge builds and checks, you approve"
    body: "The Loop pane asks a model for typed ops, builds them, runs the checks as plain code and feeds failures back, within budgets for rounds, tokens, cost and 900 seconds. It stops for your approval, and N variants can run in parallel, ranked. The tests use a mocked model. The roadmap's target, three variants from a tagged board and a one-line brief, has not been shown with a real model."
    status: partial
  - title: "Bring your own key"
    body: "Forge talks to Anthropic or to any OpenAI-compatible endpoint, such as OpenRouter or Ollama. Your key stays in the browser and goes only to the endpoint you set. There is no Forge backend. You can also type words in a numeric field, such as twice the wall plus clearance, and the model turns them into an expression. One model setting serves both designer and critic."
    status: shipped
  - title: "Selection actions in every mode"
    body: "In Select, Pick or Measure, selecting a feature or a body brings up a bar with Move or Rotate, Duplicate, Copy and Paste, Hide, Isolate, Lock, Frame and Delete. Right-click, or a long press on a phone, opens the same list. Each action is one undoable step. Locked items keep only Hide, Lock and Frame."
    status: shipped
  - title: "Extensions: plugins and extensions, one system, two tiers"
    body: "One package format, .alloyext. What a package asks for decides its tier: a plugin adds feature types, checks, importers, exporters or AI tools; an extension can also have its own pane, viewport overlays, GPU access, a runner or a network host. You install from a file, a URL or a bundled sample, read a consent prompt that lists every permission in words, and switch it on per project. Each package runs in its own Worker. Removing one never breaks a saved project. The integrity check is tamper-evidence, not a signature, and the Worker sandbox is defence in depth, not a hard boundary. No style pack or template ships as an extension yet."
    status: partial
  - title: "Analysis: an Analyze tab, and a validity on every result"
    body: "With an analysis package on, an Analyze tab takes materials, ambient, heat sources, mounts and loads, runs with progress and Cancel, draws fields in the viewport with a legend and probe, and exports a report zip. Every result says whether it is validated, an estimate or experimental, and an experimental result never decides a pass or a fail. Material values are typical, not measured. None of the five packages below has reached validated."
    status: partial
  - title: "A1, thermal estimate: an estimate"
    body: "A plugin. A thermal resistance network gives a quick temperature estimate for the enclosure, with vents, and AI tools to ask for a target temperature or to set vents."
    status: partial
  - title: "A2, 3D thermal: an estimate"
    body: "An extension. Steady and transient heat conduction on a voxel grid, solved on WebGPU with a CPU fallback. Every result states its voxel size and grid limits. It stays an estimate until a reference case against Elmer exists."
    status: partial
    image: alloyforge.analyze.desktop.dark
  - title: "A3, structural: an estimate"
    body: "An extension. Linear elasticity on the voxel grid, with fixed and slider mounts and force, pressure and acceleration loads. It reports displacement, stress and a safety factor with a knock-down for the print direction. A stress peak on a boundary voxel is flagged as a likely edge artefact."
    status: partial
  - title: "A4, Alloy Runner: an estimate at best"
    body: "An extension and a small server you run yourself, which meshes with gmsh and solves with Elmer. Results are an estimate at best. The Elmer path has never been run against real Elmer, because it was not available when this was built, and the OpenFOAM path is written and tested against stubs only."
    status: partial
  - title: "A5, airflow: an estimate, and an experimental mode"
    body: "An extension. A lattice Boltzmann solver gives speed, pressure, dead zones, streamlines and the flow through each vent. It is an estimate: the enclosure has not been compared with OpenFOAM, and the WebGPU path has been run only on a software adapter, so its speed on a real GPU is not known. Natural convection is experimental, on the CPU only."
    status: partial
  - title: "A6, durability and mechanical risk"
    body: "In the plan: joint, preload and creep; fatigue, thermal cycling and humidity; modes and random vibration; shock; and a ranked risk register. There is a written spec and no code. Any life figure would be an estimate."
    status: planned
  - title: "Exports"
    body: "STL, OBJ, STEP and the project as JSON. STEP is true B-rep on the Open Cascade kernel and planar faces on Manifold, where curved surfaces export as facets. STEP and STL import. There is no 3MF export."
    status: shipped
  - title: "A phone-width layout"
    body: "Under 900 px wide the panes become bottom sheets. It is tested in headless Chrome at 390 px. It has not been measured on a real phone."
    status: partial
    image: alloyforge.enclosure.phone.dark
neverHappens:
  - "No account and no install. It opens in the browser and nothing signs you in."
  - "No telemetry inside the app. forge.asystemofcells.com is a separate deployment of static files with no analytics and no backend."
  - "Your models stay in the browser. The one exception is the Alloy Runner: a design goes only to the address you typed, and only after you press Run and confirm."
  - "AI calls go only to the endpoint you configure, with the key you keep in the browser."
openSource:
  isOpen: false
  licence: "Source-available (PolyForm Noncommercial 1.0.0)"
  repo: "mbaliga/Alloy"
  note: "Free for noncommercial use. Companies need a commercial licence from the copyright holder. Third-party parts, including Open Cascade and Manifold, keep their own licences."
faq:
  - q: "Do I need an account?"
    a: "No. Open forge.asystemofcells.com and start. Projects are kept in your browser. Nothing is stored on a server."
  - q: "Can I rely on the analysis results?"
    a: "Not as proof. All five packages return an estimate or, for natural convection, an experimental result. The reference runs against Elmer and OpenFOAM have not been done. Use them to compare designs and to find problems early, then test a real part."
  - q: "Can I run it myself?"
    a: "Yes. It is static files: build it with npm run build and serve the dist folder. The build is about 32 MB, mostly the Open Cascade WebAssembly. Running it with no network at all has not been checked."
  - q: "Is it free?"
    a: "For noncommercial use, yes, under PolyForm Noncommercial 1.0.0. A company needs a commercial licence. Write through the contact page."
ownerNotes:
  - "Facts from mbaliga/Alloy main at f0035ec5: forge/README.md, docs/FORGE_ROADMAP.md, docs/EXTENSIONS_SPEC.md, docs/ALLOY_FAMILY.md. The roadmap's status paragraph is behind main (it still calls A0 to A5 unmerged); the README on main documents them as built, and git log shows their merges."
  - "forge.asystemofcells.com returned 502 from the build sandbox on 2026-11-29. Confirm the Vercel project is live before merging this PR."
  - "Images: built-in demo content only (the default enclosure project, and New from template then PCB enclosure with its invented board). Captured in headless Chrome with software WebGL. The phone view is a 390 px viewport, not a phone."
  - "No 3MF export exists in forge/src; the page says so."
  - "Status beta is from ALLOY_FAMILY.md ('working beta')."
---
