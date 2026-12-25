# Plain log

A log kept in one ordinary text file, in a folder you choose. Every tap adds an entry at the end:

```
2026-01-31 09:12  Start

2026-01-31 09:40  Called the plumber, coming Tuesday

2026-01-31 11:05  Stop
```

- **Log typed text** adds the selection, or everything in the field if nothing is selected.
- **Log clipboard** adds what you copied.
- **Start**, **Stop** and **Mark** add the time and that word. They read no text.

Any app that opens text files can read the log. If the folder is one you sync, the log syncs too.

## Options

| Option | What it does |
|---|---|
| Log folder | Chosen once. Clackpad can write there and nowhere else. |
| File name | `log` to start with. Use `{{date}}` for a new file each day. |
| File type | `.txt` or `.md` |
| In front of each entry | Date and time, time only, or nothing |

## Good to know

- Entries are only ever added. Nothing in the file is changed or removed.
- There is a blank line between entries.
- A log can grow to 5 MB. After that, choose a new file name.

## Install

1. In Clackpad open **Extensions**, then **Browse**, and choose Plain log. Check the permission list and tap **Install**.
2. Open Plain log in the list and switch it on. Installing never switches it on.
3. Tap **Folder and file name** in the Log tab and choose a folder.

Needs Clackpad build 50 or newer.

## Permissions

| Permission | Why |
|---|---|
| `typed:read` | Log typed text |
| `clipboard` | Log clipboard |
| `folder:write` | To write the file in your folder |

Text is read only when you tap a button, and never in password, incognito or never-learn fields. It goes into your file and nowhere else.

## License

MIT ([LICENSE](LICENSE)). The logo was drawn for this project.
