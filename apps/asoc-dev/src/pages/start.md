---
layout: ../layouts/DocLayout.astro
title: Start here
description: Three ways to make something for the apps, and which one fits what you have in mind.
---

There are three ways in. A theme changes how an app looks. An extension adds something it can do. A connection lets your own app talk to one of ours.

## Make a theme

You need colours and about ten minutes. The [theme maker](/themes/maker/) writes the file for you, in the format each app reads, and tells you when a colour had to move so people can read it.

1. Open the [theme maker](/themes/maker/) and start from a preset.
2. Change the eight colours. Light and dark are separate.
3. Save the file for your app and send it to your phone.
4. Import it. Each app's page says where.

## Make an extension

Two apps run extensions today.

**Clackpad**, the keyboard, takes packages made of plain JSON. You describe buttons and what they type, open or save, and the keyboard does the work. No code runs in the keyboard. [Make your first extension](/clackpad/extensions/).

**Alloy Forge**, the 3D design tool, takes packages with JavaScript in them. Your code runs in its own worker and can only call what it asked permission for. [Make your first plugin](/alloy/first-plugin/).

You need Node 20 or newer for the command line tools. They have no other dependencies.

## Connect your app

[ASOM](/asom/) answers the OpenAI chat API on the phone itself, so an app that already speaks it needs a new address and a token. [Ebbflow](/ebbflow/) will read activity that your app chooses to share, once the person agrees.

## What the marks mean

| Mark | Meaning |
|---|---|
| <span class="st"><i class="in"></i>In the app</span> | It is in the app's current code. |
| <span class="st"><i class="next"></i>Written, not released</span> | It works on a branch that nobody has been given yet. |
| <span class="st"><i class="plan"></i>Planned</span> | There is nothing to use. |

Every example file on this site was run through the app's own code or its validator before it went up. The ASOM and Ebbflow samples come from their source, and we haven't run them. We read the code to write these pages and have not tried every step on every phone.
