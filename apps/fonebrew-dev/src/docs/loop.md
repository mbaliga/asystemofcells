# Loop file, version 1

A loop is work an agent repeats: steps, the choices between them, and the tools they may use. Fonebrew saves one as a single JSON file named `something.floop.json`. A copy of the drawing as BPMN 2.0 is inside, so the loop also opens in other diagram tools. Anyone may read, write and implement this format under Apache-2.0.

## What is in the file

| Field | What it says |
|---|---|
| `packageFormat`, `packageFormatVersion` | `"fonebrew-loop-package-document"` and `"1.0.0"` |
| `manifest` | Its id and version, license, who made it, which versions it works with, and a hash of each part |
| `definition` | The loop itself: `id`, `name`, `objective`, `nodes`, `edges` |
| `definitionBpmnXml` | The same drawing as BPMN 2.0 |
| `readme`, `licenseText` | Optional, as plain text |
| `signature` | Optional. Who vouches for it, over the hash of everything a person or a model reads in it |

## Steps

Each entry in `nodes` has an `id`, a `kind`, a `name`, a place (`x`, `y`, `width`, `height`, whole numbers) and `ext`, where Fonebrew keeps its own words about the step.

| `kind` | On the map |
|---|---|
| `START_EVENT` | Where it begins. Exactly one |
| `TASK` | A step a model does. `ext.systemPrompt` is what it is told, `ext.role` who it is, `ext.model` which model |
| `EXCLUSIVE_GATEWAY` | A choice between ways on |
| `SERVICE_TASK` | A step a tool does, named in `ext.tool`, with its arguments in `ext["arg.*"]` |
| `END_EVENT` | Where it ends. At least one |

Other BPMN tasks open too, and run like a `TASK`.

## What a step is given

Every step gets its own instructions, and then one text: the objective, followed by what each step before it answered. It ends with `Produce your contribution as` and the step's role.

`${name}` anywhere in the objective, the instructions or a tool's arguments is a blank. Fonebrew asks for each one before a run and won't start while one is empty.

## Choices

A choice looks at the last answer. The ways out are tried in order, and the first whose `condition` holds is taken. If none does, the way without a condition is.

| `condition` | Holds when the answer |
|---|---|
| `approved`, `!approved` | starts with APPROVE, or doesn't |
| `contains(text)`, `!contains(text)` | has the text in it, or doesn't |
| `equals(text)` | is exactly the text |
| `startsWith(text)` | starts with the text |
| `length>200`, `length<200` | is longer, or shorter, in characters |
| `is-empty`, `is-not-empty` | is blank, or isn't |

Put `-ci` after `contains`, `equals` or `startsWith` to ignore capitals. There are no regular expressions, on purpose: a condition can never hang a run.

## Tools

| `ext.tool` | Arguments | Reach |
|---|---|---|
| `search_workspace` | `query`, `limit` | Reads what is on the phone and sends nothing |
| `http_request` | `url`, `method`, `body`, `contentType` | Reaches the address you give it, over https, with no sign-in |
| `run_command` | `command`, `target`, `project` | Runs a command on the phone or in Termux |

A run with a tool that reaches out or runs something starts only after the person has seen each address and command and said yes. What a tool brings back is marked as data in the text the next step gets, so that a web page can't pass for an instruction.

## How it stops

A run takes 24 steps at most. A person can set a lower limit, and limits on time, tokens and money. A run also ends when no way leads on.

## The hashes

Each part is hashed in one agreed form, `fb-loop-canon-1`: keys sorted, text in Unicode NFC, whole numbers only, no spaces. `packageContentDigest` is the SHA-256 of the list of parts, sorted by path. Two files with the same digest hold the same loop, whoever saved them.

## When a file is refused

- It is over 8 MB, isn't JSON, or was made by a newer major version.
- It holds something that looks like a password or a key.
- It holds hidden characters, which can carry words nobody sees.
- Its list of parts names a program, or a path outside the file.

Words that read like orders to a model get a warning, and the person decides.
