# Counter: Play listing

Track: internal testing. One person uses this app, so it never needs a public release.

**App name** Counter

**Short description** (80 characters at most)
The orders desk for the asystemofcells shop, on the owner's phone.

**Full description**
Counter is the orders desk of the asystemofcells shop. It is for the shop's owner: without the shop's own token it opens to a sign-in and nothing more.

What it does:
- Lists open orders by what they need next: decide, make, pack, or wait
- Accepts an order at the quoted or a changed total, and the customer gets a payment link
- Turns an order down with a reason
- Follows an order from paid to delivered, with the tracking number sent to the customer
- Shows what the Cabinet has on hold, available and sold
- Searches the last 14 months of orders
- Alerts you to new orders and payments
- Keeps orders readable without a connection, and sends what you did once there is one

No ads, no analytics, no crash reports to anyone.

**Release notes, 0.1.0**
First version.

**Graphics** `icon-512.png`, `feature-1024x500.png`. Phone screenshots: take them on the phone.

## Play Console answers

| Question | Answer |
|---|---|
| Category | Business |
| Ads | No |
| App access | Restricted: it needs the shop's owner token. On the internal testing track there is no review that needs one. |
| Data safety: collected or shared | Declare personal info (name, email address, address, phone number) and purchase history as **collected**, for app functionality, not shared. The app sends the owner's actions to the shop's own server and reads customers' details from it. |
| Encrypted in transit | Yes |
| Can users ask for deletion | Yes: Settings, Disconnect on the phone; the shop keeps the order records it must keep |
| Target audience | 18 and over |
| Financial features | None. Payments happen on Razorpay's page between the customer and the shop. |
| Foreground services | None |
| Privacy policy | `PRIVACY.md` needs a public address before Play accepts it |
