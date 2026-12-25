---
layout: ../layouts/DocLayout.astro
title: ASOM
description: One app on the phone holds the keys and routes requests to AI models. Your app talks to it over the OpenAI chat API on localhost.
app: asom
---

Your app holds no keys. The person pairs it with ASOM once, sees who is asking, and can take it back at any time. ASOM isn't released, so treat this as a look at what is coming.

## A request

```sh
curl http://127.0.0.1:11435/v1/chat/completions \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"model":"cheapest","messages":[{"role":"user","content":"hello"}]}'
```

The reply is the usual chat completion. Four headers say what happened to it.

| Header | Tells you |
|---|---|
| `X-Asom-Served-By` | The provider and model that answered |
| `X-Asom-Egress` | `local`, `cloud` or `peer`. Expect more values later |
| `X-Asom-Cost-Est` | The cost in US dollars, when it can be worked out |
| `X-Asom-Cost-Basis` | `usage` or `heuristic` |

`stream: true` streams in the usual way. `/v1/completions`, `/v1/embeddings` and `/v1/models` are there too.

## Choosing a model

Use a model's own name, or say what you want: `auto`, `cheapest`, `fastest`, `best-reasoning`, or `local-only`. The last one gives `501 LOCAL_ENGINE_ABSENT` for now, because the first version has no model on the phone.

| Send | To |
|---|---|
| `X-Asom-Policy` | Override the routing for one request |
| `X-Asom-No-Train: true` | Skip providers that train on what they're sent |
| `X-Asom-Fallback` | Name the models to try next |

## Errors

They look like OpenAI's, with a `code` you can test.

| Status | `code` | Means |
|---|---|---|
| 401 | `NOT_PAIRED` | No token, or the person withdrew it. Pair again |
| 404 | `MODEL_UNKNOWN` | Nobody serves that model |
| 501 | `LOCAL_ENGINE_ABSENT` | Asked for on-device only |
| 503 | `NO_PROVIDER_KEY` | The person hasn't added a key |

## In an Android app

There is a Kotlin client that finds ASOM, runs the pairing screen and falls back when ASOM isn't installed.

```kotlin
val pairing = AsomPairing(context)
if (pairing.status() != PairingStatus.PAIRED) pairing.pair(activity)

val client = FallbackResolver(context).resolve().client ?: return
val reply = client.chat("""{"model":"auto","messages":[{"role":"user","content":"hello"}]}""")
```

The library's manifest already asks Android for permission to see ASOM. You add a network security config that allows plain HTTP to `127.0.0.1` and nothing else. Don't set `usesCleartextTraffic` for the whole app.

The request and reply on this page come from ASOM's own recorded session and client contract. We didn't run them again. The Kotlin is written from that contract and hasn't been compiled here.
