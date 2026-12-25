# Send to Logseq

Sends what you typed or copied to your own Logseq graph. Each send is a block, and the block links to the day, so it also shows under that day's journal page:

```
- [[2026-01-31]] 14:05 Ask Asha about the lease
```

> Works with graphs kept as Markdown files. Logseq's newer database graphs are not files, so nothing can be added to them this way.

> Unofficial. Not affiliated with Logseq. See [NOTICE.md](NOTICE.md).

## Set up

A Markdown graph is a folder with a `pages` folder inside it. Tap **Connect graph** and choose that **`pages`** folder. Logseq picks up the new blocks when it next reads the folder. If the graph is open and they don't appear, use **Re-index** in Logseq.

## Options

| Option | What it does |
|---|---|
| Your graph's pages folder | Chosen once. Clackpad can write there and nowhere else. |
| Graph name | Used only by **Open graph** |
| Each send | Adds a block to one page, or creates a new page named after the first line |
| Page to add to | `Clackpad inbox` to start with |
| Link to the day's journal | Puts `[[2026-01-31]]` in front |
| Add the time | Puts `14:05` in front |
| Tag | Adds `#[[your tag]]` |

## Good to know

- It adds to a page and never changes what is there. A new page never replaces one: a second gets `(2)` in its name.
- It does not write to the `journals` folder. Logseq names those files its own way, and a second file for the same day would split the page.
- Text with several lines is one block.

## Install

1. In Clackpad open **Extensions**, then **Browse**, and choose Send to Logseq. Check the permission list and tap **Install**.
2. Open Send to Logseq in the list and switch it on. Installing never switches it on.
3. Tap **Connect graph** in the Logseq tab and choose your graph's `pages` folder.

Needs Clackpad build 50 or newer.

## Permissions

| Permission | Why |
|---|---|
| `typed:read` | Send typed text |
| `clipboard` | Send clipboard |
| `folder:write` | To write in the folder you chose |
| `uri:logseq` | Open graph |

Text is read only when you tap a button, and never in password, incognito or never-learn fields.

## License

MIT ([LICENSE](LICENSE)). The logo was drawn for this project.
