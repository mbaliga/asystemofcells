# Counter: privacy

Counter is the asystemofcells shop's own orders app. The shop's owner is its only user.

**What is on the phone.** The shop's orders: customers' names, addresses, email addresses, phone numbers, what they ordered and what they paid. Also the shop's address, its owner token and, if set, an ntfy topic and token. Both tokens are encrypted with a key held in the Android Keystore. Orders are kept in the app's own storage, which other apps cannot read. None of it goes into Android backups or phone-to-phone transfers.

**Where it goes.** To the shop's own site, over https, and nowhere else. If an ntfy topic is set, Counter also reads that topic from the ntfy server that was entered. It sends nothing to it except the topic's name and its token.

**What it does not do.** No analytics, no advertising, no crash reports to anyone, no accounts, and no access to contacts, location, camera or files. Card and bank details never reach the app: customers pay on Razorpay's page.

**When you leave it.** A call, an email, a shared payment link or a model download opens another app with that one thing. That app's own rules apply from there.

**Removing it.** Settings, Disconnect deletes the token and every saved order from the phone. Uninstalling does the same. The shop's own order records are kept by the shop, not by this app; the site's privacy page covers those.

Questions: the contact page at asystemofcells.com.
