---
layout: ../layouts/DocLayout.astro
title: Ebbflow
description: Ebbflow keeps a record of a person's rhythm. A draft contract lets other apps share totals with it, on the phone, when the person agrees.
app: ebbflow
---

If your app sees part of someone's day, such as minutes listened or practised, it can offer that to Ebbflow. The contract is called `rhythm-feed/1` and it is a draft. Nothing reads it in a release yet.

## The idea

- It stays on the phone. One app reads from the other, with no server and no account.
- The person agrees in Android's own permission dialog, app by app, and can take it back in Settings.
- You share totals. Minutes, counts and sessions, and never titles or content.
- A row is shared once it can't change. If you were wrong, you mark it withdrawn.

## Declare it

```xml
<permission
    android:name="${applicationId}.permission.READ_RHYTHM_FEED"
    android:protectionLevel="dangerous"
    android:label="@string/rhythm_feed_permission_label"
    android:description="@string/rhythm_feed_permission_description" />

<application>
    <provider
        android:name="com.asystemofcells.rhythmfeed.RhythmFeedProvider"
        android:authorities="${applicationId}.rhythmfeed"
        android:exported="true"
        android:readPermission="${applicationId}.permission.READ_RHYTHM_FEED">
        <meta-data android:name="com.asystemofcells.rhythm_feed" android:value="1" />
    </provider>
</application>
```

## Write to it

```java
RhythmFeedStore feed = RhythmFeedStore.get(context);
feed.defineSignal("bocal.practice.minutes", "Practice", "min", "practice", "sum");
feed.addMinutesAcrossHours("bocal.practice.minutes", sessionStart, sessionEnd);
```

| Call | For |
|---|---|
| `addToHour(key, at, delta, unit)` | Counting something by the hour |
| `addMinutesAcrossHours(key, start, end)` | Minutes, split at each hour |
| `recordSpan(key, start, end, value, unit)` | One finished session |
| `recordPoint(key, at, value, unit)` | One reading |
| `retract(id, at)` | Taking a row back |

Keys start with your app's short name. Categories are activity, heart, sleep, mind, device, practice, context and other.

Both samples are from the [draft contract](https://github.com/mbaliga/Shared-Libraries-asoc) and haven't been compiled here.
