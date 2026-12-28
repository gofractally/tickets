# API reference

The API explorer shows parameter types, examples and return values. The descriptions in this reference apply to the schema versions bundled with this release.

## Reading the types

A question mark marks an optional value. In a GraphQL query, an exclamation mark means a value must be present. Square brackets describe a list. In a service signature, `u32` and `u64` are unsigned integers. Preserve all digits when passing a 64-bit ID through JavaScript.

## Actions

### assign

`assign(event: u64, account: AccountNumber, active: bool)`

An organizer appoints or removes one usher for an event. Repeat for additional ushers. An organizer who scans must also hold an appointment.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **account**  Existing Psibase account to appoint, or the previously assigned account to remove.
- **active**  True grants check-in authority for this event. False revokes it.

**Returns**  No value. A change sends Assigned to the organizer and the affected account. Repeating the current state does nothing.

```
{"event": 7, "account": "door", "active": true}
```

### bind

`bind(id: u32, revision: u64, key: hex)`

The owner prepares, replaces or disables a device pass on an unused ticket with no outstanding NFT offer. Each successful change advances the ticket revision and invalidates older entry codes.

- **id**  Global NFT ID of the ticket, independent of its event-local serial.
- **revision**  Current Ticket revision. Use 0 only to set a nonempty first binding on an unbound ticket accepted by this buyer through nft.debit in the same transaction.
- **key**  SHA-256 digest of the compressed P-256 public key, 32 bytes encoded as 64 hex digits. An empty value clears the binding. Keep the private key on the device.

**Returns**  No value. Read the updated Ticket for its new revision and admission context.

```
{"id": 101, "revision": 4, "key": ""}
```

### buy

`buy(event: u64, id: u32, revision: u64, resale: bool, token: u32, amount: u64)`

Buy one new ticket or settle one resale between the sale time and the event end. In a single transaction place the buyer’s exact tokens.transfer to their Tickets holding immediately before buy and their nft.debit immediately after. The client plugin coordinates Wallet and NFT approvals. Any failing step rolls back the purchase.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **id**  Nonzero NFT ID. For a primary sale choose an available ID. For resale use the ID already in the listing.
- **revision**  Expected Event revision for a new ticket or Listing revision for a resale. A stale quote fails.
- **resale**  False buys from the organizer. True buys another holder’s listed ticket. A seller cannot buy their own listing.
- **token**  Numeric ID of one payment option in the current quote.
- **amount**  Exact integer amount for that token in its smallest units. Overpayment, underpayment and combining quotes are rejected.

**Returns**  No action payload. On success the buyer owns the NFT. A primary sale increases issued. A resale pays the seller and removes the listing.

```
{"event": 7, "id": 101, "revision": 1, "resale": false, "token": 1, "amount": 1250}
```

### consume

`consume(event: u64, id: u32, issued: u32, scan: u64)`

An appointed usher admits one guest during the entry window. The transaction must include the matching tickets+255 claim and proof from the holder’s signed presentation. A listed, offered, already used or unbound NFT cannot be admitted.

- **event**  Event ID selected by the usher. The ticket must belong to this event.
- **id**  NFT ID from the guest’s 72-byte presentation.
- **issued**  Signed Unix time in seconds from the QR code. The chain accepts up to 5 seconds ahead of its clock and rejects ages of 60 seconds or more.
- **scan**  Nonzero 64-bit correlation ID selected by the scanning client. Use a new random ID for each attempt and check Receipt.scan.

**Returns**  No action payload. Success creates one receipt, marks the ticket used, clears its binding and increments the organizer’s count. Match the receipt to this scan before admitting the guest.

### create

`create(title: string, venue: string, zone: string, starts: u32, ends: u32, sale: u32, capacity: u32, prices: [Price], brochure: string) → u64`

Publish an event and its immutable Markdown brochure. The sending account becomes the organizer and receives primary-sale proceeds. Tickets must first have installed its NFT policy.

- **title**  Public event name. Must contain non-whitespace text and fit in 120 UTF-8 bytes.
- **venue**  Public location or address. Must contain non-whitespace text and fit in 240 UTF-8 bytes.
- **zone**  Nonblank display time zone of up to 64 UTF-8 bytes, such as UTC. The time fields themselves remain Unix seconds.
- **starts**  Unix second at which admission opens, inclusive. Must be at or after sale and strictly before ends.
- **ends**  First Unix second when purchases and admission are closed. Must be later than starts and the current chain time.
- **sale**  First Unix second when purchases are allowed, inclusive. Must be at or before starts.
- **capacity**  Positive maximum number of original tickets. Use, resale, transfer and burning never restore capacity.
- **prices**  One to eight alternative prices. Each must use a distinct, active token with built-in transfers and reads, a positive integer amount in its smallest units and immediate payment enabled for the seller.
- **brochure**  Public Markdown, up to 7,168 UTF-8 bytes. An empty brochure is allowed.

**Returns**  New positive event ID. The service publishes Event with revision 1 and sends the organizer an initial Stats count of zero.

```
{"title": "Winter market", "venue": "Clocktower", "zone": "UTC", "starts": 2000000000, "ends": 2000010800, "sale": 1999913600, "capacity": 100, "prices": [{"token": 1, "amount": 1250}], "brochure": "# Main hall"}
```

### init

`init()`

The tickets account registers its NFT issuer policy for offers, withdrawals, acceptances and burns. Only the service itself may run this setup.

**Returns**  No value. Repeating setup preserves events, issued tickets, admission bindings, receipts and counters.

### list

`list(id: u32, prices: [Price])`

An owner sets or replaces the resale price of an unused ticket before its event ends. First offer the NFT to tickets. The owner retains title until settlement and can cancel the pending offer using the NFT service’s uncredit action through an authorized client.

- **id**  NFT ID that the sender owns and has offered to the tickets account.
- **prices**  One to eight alternative prices. Each must use a distinct, active token with built-in transfers and reads, a positive integer amount in its smallest units and immediate payment enabled for the seller.

**Returns**  No value. The public Listing and private Ticket carry the same new revision. Entry remains disabled while the NFT is on offer.

```
{"id": 101, "prices": [{"token": 1, "amount": 1250}]}
```

### nftMoved

`nftMoved(nft_id: u32, what: u8, from: AccountNumber, to: AccountNumber)`

Issuer callback invoked only by the NFT service. Tickets checks the owner and pending offer, then updates the ticket or removes it on burn. Rejecting a movement rolls back the NFT action. Used tickets cannot move.

- **nft_id**  Global NFT ID of the ticket, independent of its event-local serial.
- **what**  One movement code. 1 means offered, 2 withdrawn, 4 accepted and 8 burned. Do not combine flags.
- **from**  Owner immediately before this NFT movement. Must match the Tickets ledger.
- **to**  Intended or accepting recipient. A withdrawal identifies the previous intended recipient. A burn uses the empty account.

**Returns**  No value. A completed transfer clears the previous device binding. Withdrawing or accepting an offer removes its listing. Affected accounts receive Ticket or Lost updates.

### open

`open(token: u32)`

Prepare a supported Wallet token for checkout. This lets Tickets settle the buyer’s holding and lets the buyer withdraw an unused deposit. The standard purchase sequence is open, payment, buy, NFT acceptance and optional device binding.

- **token**  Token ID from the selected price. The token must exist, remain active and use built-in ledger reads and transfers.

**Returns**  No value. This step configures receipt terms and does not itself transfer funds.

```
{"token": 1}
```

### serveSys

`serveSys(request: HttpRequest, socket: i32?, user: AccountNumber?) → HttpReply?`

Serve the Tickets query endpoint or a file from the app site. Only http-server can call this entry point. A proxy request has no authenticated reader and receives only public data.

- **request**  HTTP request forwarded by http-server, including the target, headers and body bytes.
- **socket**  Optional socket handle from http-server. This implementation does not use it.
- **user**  Session account supplied by http-server. An absent account has no private ticket, roster or admission access.

**Returns**  The PQL response, an app site response, or no response when neither handler recognizes the request.

## UI events

### Event

`Event(event: Event)`

Public notification when an organizer publishes an event or a buyer receives a newly issued ticket.

- **event**  Complete public event, including the latest issued count, prices and brochure revision.

**Returns**  Replace the cached Event by event.id. Use capacity minus issued for the remaining primary inventory.

### Ticket

`Ticket(ticket: Ticket)`

Private holding or incoming-offer update. The owner sees the current binding. A prospective recipient sees empty key and context fields.

- **ticket**  Ticket state visible to this reader. Compare owner and offered with the signed-in account to distinguish holdings from incoming offers.

**Returns**  Replace the ticket by NFT ID. Discard older presentation data when the revision changes.

### Lost

`Lost(id: u32)`

Private notice that an old owner or intended recipient no longer has access. Transfers, resale, withdrawal of an incoming offer and burns can trigger it.

- **id**  NFT ID to remove from this account’s view.

**Returns**  Remove the local ticket or incoming offer and stop presenting its cached pass.

```
{"id": 101}
```

### Listing

`Listing(listing: Listing)`

Public notification when the owner lists or reprices an NFT for resale.

- **listing**  Current resale terms including NFT ID, event ID, seller, revision and alternative prices.

**Returns**  Insert or replace the offer by listing.id. Purchases must use the published revision and one exact price.

```
{"listing": {"id": 101, "event": 7, "seller": "alice", "revision": 5, "prices": [{"token": 1, "amount": 1250}]}}
```

### Unlisted

`Unlisted(id: u32)`

Public removal of a resale offer after withdrawal or settlement.

- **id**  Ticket NFT ID whose listing is no longer active.

**Returns**  Remove the resale by NFT ID. This notice alone does not identify a buyer or show that payment occurred.

```
{"id": 101}
```

### Assigned

`Assigned(usher: Usher, active: bool)`

Private roster change sent to the event organizer and the affected account. Repeating an unchanged assignment produces no notification.

- **usher**  Event ID and account for this appointment.
- **active**  True means newly authorized. False means removed from this event’s roster.

**Returns**  Add or remove the appointment keyed by event and account, and update check-in controls.

```
{"usher": {"event": 7, "account": "door"}, "active": true}
```

### Stats

`Stats(stats: Stats)`

Organizer-only total published when an event is created and after each successful admission.

- **stats**  Event ID and cumulative admitted count, starting at zero.

**Returns**  Replace the previous admission count for this event. Adding the value as a delta would overcount guests.

```
{"stats": {"event": 7, "admitted": 12}}
```

### Admitted

`Admitted(receipt: Receipt)`

Private proof of a recorded admission sent to the usher whose transaction succeeded.

- **receipt**  Successful check-in record including chain timestamp, block number and the submitted scan ID.

**Returns**  Match the event, NFT ID, usher and scan ID to the pending attempt. An earlier receipt is not confirmation of a new scan.

```
{"receipt": {"event": 7, "id": 101, "usher": "door", "scan": 309, "used": 2000000034, "block": 8123}}
```

### Changed

`Changed(id: u32)`

Public notice that a ticket’s gate data may be stale. It reveals the NFT ID but omits the holder, event, binding and reason.

- **id**  NFT ID whose admission context may have changed or disappeared.

**Returns**  Invalidate the cached scan by ID. An assigned usher can request the current context before checking another presentation.

```
{"id": 101}
```

## Actions

### verifySys

`verifySys(transactionHash: hex, claim: Claim, proof: hex) → bool`

Verify the holder’s P-256 signature for a Tickets admission claim. The usher authorizes the surrounding transaction separately. The consume action still checks the event, roster, ticket revision and presentation time.

- **transactionHash**  Transaction digest supplied by the verification runtime. This verifier checks the separate application digest in claim instead.
- **claim**  A tickets+255 claim with exactly 64 bytes of rawData. Its first 32 bytes commit to the admission public key and the next 32 identify the signed presentation digest.
- **proof**  Exactly 97 bytes encoded as hex. Concatenate the 33-byte compressed P-256 public key and the 64-byte canonical low-S signature. The scanner constructs this proof.

**Returns**  Returns true for a valid proof and false for malformed evidence, a key commitment mismatch or an invalid signature. Verification alone does not consume a ticket.

## Queries

### brochure

`brochure(id: UInt64!, revision: UInt64!): String`

Fetch the organizer’s public event brochure separately from the event list. Treat the returned Markdown as publisher content.

- **id**  Event ID returned by create. Use the event ID, not a ticket serial.
- **revision**  Use the revision from the public Event record. Newly published events start at revision 1.

**Returns**  Markdown text, possibly empty, or null if the event and revision pair does not exist.

```
{"id": 7, "revision": 1}
```

### brochures

`brochures(ids: [UInt64!]!, revision: UInt64!): [String]`

Load several public brochures at one shared event revision. Group events by revision before batching them.

- **ids**  Up to 32 event IDs in the desired result order.
- **revision**  Use the revision from the public Event record. Newly published events start at revision 1.

**Returns**  One Markdown string or null per input position. More than 32 IDs fails the request.

```
{"ids": [7, 12], "revision": 1}
```

### desk

`desk(after: UInt64, first: Int): Desk!`

Load the public event and resale lists together with the signed-in reader’s holdings, incoming offers, usher assignments and organizer counts. Each list applies the same numeric cursor to its own key. Page a single list using its last key, and use roster for a complete event roster.

- **after**  Exclusive cursor, default 0. Events, stats and appointments use the event ID. Tickets and listings use the NFT ID.
- **first**  Maximum entries per list, default 64. Use 0 through 64. Larger requests are capped at 64.

**Returns**  A Desk with up to first entries per list. Anonymous readers receive public events and listings with empty private lists.

```
{"after": 0, "first": 16}
```

### receipt

`receipt(event: UInt64!, id: Int!): Receipt`

Check whether the current usher successfully admitted this ticket. Compare the stored scan ID to the one submitted to distinguish this attempt from an earlier success.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **id**  Global NFT ID of the ticket, independent of its event-local serial.

**Returns**  The receipt only if the event matches and the reader was the admitting usher. Otherwise null.

```
{"event": 7, "id": 101}
```

### receipts

`receipts(event: UInt64!, ids: [Int!]!): [Receipt]`

Reconcile several check-ins at one event for the signed-in usher.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **ids**  Up to 32 ticket NFT IDs for this event. Include each ID in the order you want the results.

**Returns**  One receipt per input position, with null for missing, mismatched or inaccessible admissions. More than 32 IDs fails the request.

```
{"event": 7, "ids": [101, 102]}
```

### roster

`roster(event: UInt64!, after: UInt64): [Usher!]!`

List active usher appointments for an event in ascending numeric account order. Only the event organizer can read the full roster.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **after**  Exclusive numeric account cursor. Omit it or use 0 for the first page, then pass the last usher’s account number. The client plugin exposes this as number.

**Returns**  Up to 64 assignments after the cursor. An unknown event, unauthorized session or exhausted page yields an empty list.

```
{"event": 7, "after": 0}
```

### scan

`scan(event: UInt64!, id: Int!): Scan`

Read the current admission context as an assigned usher. Use it to check the signed presentation. This read neither reserves the ticket nor records admission.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **id**  Global NFT ID of the ticket, independent of its event-local serial.

**Returns**  A current admission record or null if the ticket is missing, belongs to another event or the reader is not an assigned usher.

```
{"event": 7, "id": 101}
```

### scans

`scans(event: UInt64!, ids: [Int!]!): [Scan]`

Read admission contexts for multiple ticket NFTs at the same event as an assigned usher. The service checks eligibility again at consume time.

- **event**  Event ID returned by create. Use the event ID, not a ticket serial.
- **ids**  Up to 32 ticket NFT IDs for this event. Include each ID in the order you want the results.

**Returns**  One Scan or null per requested ID, preserving order. Missing, unrelated and unauthorized tickets return null. More than 32 IDs fails the request.

```
{"event": 7, "ids": [101, 102]}
```

### token

`token(id: Int!): Token`

Look up a token’s current Wallet display information through the client plugin. Use the numeric ID for payment and precision for formatting.

- **id**  Numeric Wallet token ID from a Price or Quote.

**Returns**  A Token with label and decimal places, or null when metadata is unavailable.

```
{"id": 1}
```

### tokens

`tokens(ids: [Int!]!): [Token]`

Resolve display metadata for several payment tokens in the client plugin.

- **ids**  Up to 32 numeric Wallet token IDs. Output order matches this list.

**Returns**  One Token or null per input position. More than 32 IDs fails the request.

```
{"ids": [1, 2]}
```

## Tables

### BrochureTable

`BrochureTable: BrochureRow`

Stores immutable event brochures separately so browsing inventory does not transfer every Markdown body.

**Returns**  One BrochureRow per (event, revision). Use the pair from the Event to retrieve the matching text.

### EventTable

`EventTable: EventRow`

Holds public event terms and issuance totals alongside the organizer’s admission count.

**Returns**  Primary key id. The (organizer, id) index supports each organizer’s paged totals.

### ListingTable

`ListingTable: ListingRow`

Holds the current public resale price options for individual ticket NFTs. Repricing updates the same entry.

**Returns**  One ListingRow per NFT ID. Withdrawal or settlement removes the row. Recheck the event deadline before showing a purchase button.

### ReceiptTable

`ReceiptTable: ReceiptRow`

Stores the successful check-in record for each admitted ticket. A failed or repeated attempt cannot replace it.

**Returns**  One ReceiptRow per NFT ID. The public-facing receipt query checks the event and admitting account before returning data.

### SequenceTable

`SequenceTable: SequenceRow`

Allocates increasing event IDs across all organizers. The first event receives ID 1.

**Returns**  A singleton SequenceRow with an empty primary key. latest records the last allocated event ID.

### TicketTable

`TicketTable: TicketRow`

Tracks the admission state of issued NFTs and mirrors NFT ownership and pending transfers. Used tickets retain their stub. Burning an unused NFT removes its row.

**Returns**  Primary key id. Secondary keys (owner, id) and (recipient, id) support holdings and incoming offers. Recipient views omit admission key data.

### UsherTable

`UsherTable: UsherRow`

Records active appointments. Removing an usher erases the relevant row without removing completed receipts.

**Returns**  Primary key (event, account). Secondary keys (organizer, event, account) and (account, event) support organizer and usher views.

## Types

### AccountNumber

`AccountNumber = { value: u64 }`

Psibase account identity used for organizers, owners, sellers, recipients and ushers.

**Returns**  value is the packed unsigned 64-bit account identifier. Use the Psibase account codec to convert between names and numeric values.

### BrochureRow

`BrochureRow = { event: u64, revision: u64, markdown: string }`

Versioned Markdown attached to one event.

**Returns**  event and revision identify the exact brochure. markdown is the public UTF-8 content, up to 7,168 bytes.

```
{"event": 7, "revision": 1, "markdown": "# Main hall"}
```

### Event

`Event = { id: u64, organizer: AccountNumber, title: string, venue: string, zone: string, starts: u32, ends: u32, sale: u32, capacity: u32, issued: u32, revision: u64, prices: [Price] }`

Public terms of an event. The organizer receives primary-sale payments. A buyer selects one complete option from prices.

**Returns**  id identifies the event. title, venue and zone describe it. sale and starts are inclusive Unix seconds and ends is exclusive. capacity caps issuance, issued counts all original tickets and revision identifies the terms and brochure.

### EventRow

`EventRow = { id: u64, organizer: AccountNumber, data: Event, admitted: u32 }`

Persistent event record used by the service to enforce capacity and count admissions.

**Returns**  id and organizer mirror the keys in data, the public Event. admitted is the cumulative successful check-in count exposed through organizer Stats.

### Listing

`Listing = { id: u32, event: u64, seller: AccountNumber, revision: u64, prices: [Price] }`

An owner’s public offer to sell one existing ticket. A listing does not mint another NFT.

**Returns**  id identifies the NFT, event links it to its event and seller receives payment. revision must match the ticket when the buyer settles one of the prices.

```
{"id": 101, "event": 7, "seller": "alice", "revision": 5, "prices": [{"token": 1, "amount": 1250}]}
```

### ListingRow

`ListingRow = { id: u32, data: Listing }`

Stored secondary-market quote. A ticket can have at most one current listing.

**Returns**  id is the primary NFT key and data contains the complete Listing at that revision.

### Price

`Price = { token: u32, amount: u64 }`

One complete payment option for one ticket. Multiple options let a buyer choose a token.

**Returns**  token is the numeric token ID and amount is a positive integer in base units. At precision 2 an amount of 1250 represents 12.50 tokens.

```
{"token": 1, "amount": 1250}
```

### Receipt

`Receipt = { event: u64, id: u32, usher: AccountNumber, scan: u64, used: u32, block: u32 }`

Record created by a successful admission. The receipt identifies the accepting usher and the specific scan.

**Returns**  event identifies the event and id the NFT. usher submitted the successful transaction. scan is its nonzero correlation ID, used the admission time in Unix seconds and block the inclusion height.

```
{"event": 7, "id": 101, "usher": "door", "scan": 309, "used": 2000000034, "block": 8123}
```

### ReceiptRow

`ReceiptRow = { id: u32, data: Receipt }`

Persistent check-in evidence for a single ticket.

**Returns**  id is the NFT primary key. data contains the Receipt, including the matching event and usher used for access checks.

### SequenceRow

`SequenceRow = { latest: u64 }`

The event-number allocator shared across the service.

**Returns**  latest is the greatest event ID issued so far. Creation increments it once, beginning from zero when no row exists.

```
{"latest": 7}
```

### Ticket

`Ticket = { id: u32, event: u64, serial: u32, owner: AccountNumber, offered: AccountNumber?, revision: u64, key: hex, context: hex, used: u32 }`

The issued ticket, its transfer state and its current admission binding. The holder can present an unused ticket only while there is no pending offer.

**Returns**  id is the NFT ID and serial is the one-based issue number within event. owner holds title. offered names a pending recipient. revision changes when admission data or ownership changes. key and context are 32-byte digests when bound. used is zero until admission, then its Unix timestamp.

### TicketRow

`TicketRow = { id: u32, owner: AccountNumber, recipient: AccountNumber, data: Ticket }`

Indexed ticket record that lets an account find both holdings and incoming NFT offers.

**Returns**  id and owner mirror the Ticket in data. recipient is the outstanding offer destination or the zero account when absent. An incoming view clears key and context.

### UsherRow

`UsherRow = { event: u64, account: AccountNumber, organizer: AccountNumber }`

One active authorization to check in guests. There is no row for a revoked appointment.

**Returns**  event and account identify the appointment. organizer is the event creator, retained for roster lookups.

### AccountNumber

`AccountNumber = { value: u64 }`

Psibase session identity received by the Tickets query service from http-server.

**Returns**  value is the packed 64-bit account identifier. An absent user in serveSys indicates a reader with public access only.

### HttpHeader

`HttpHeader = { name: string, value: string }`

A single HTTP header field forwarded to or returned from the query service.

**Returns**  name is the HTTP field name and value is its text. A headers array can contain multiple fields.

```
{"name": "Accept", "value": "application/json"}
```

### HttpReply

`HttpReply = { status: u16 = 200, contentType: string, body: hex, headers: [HttpHeader] }`

Response produced by a recognized Tickets PQL or site request.

**Returns**  status is the HTTP status code, default 200. contentType is the media type. body holds response bytes encoded as hex in JSON and headers carries any extra fields.

### HttpRequest

`HttpRequest = { host: string, method: string, target: string, contentType: string, headers: [HttpHeader], body: hex }`

Incoming request routed by http-server to tickets+1. Account identity is passed separately to serveSys.

**Returns**  host identifies the virtual host. method is the HTTP verb and target is the request path with any query string. contentType and headers describe the body, which is hex in JSON.

### AccountNumber

`AccountNumber = { value: u64 }`

The Claim wire type retains the AccountNumber field shape. In this field the eight bytes represent a stored code ID.

**Returns**  For an admission claim, use the eight-byte code ID of the current validator on tickets+255, as resolved by the host.

### Claim

`Claim = { service: AccountNumber, rawData: hex }`

Admission claim checked by tickets+255 and matched by tickets.consume against the current chain, ticket, owner, binding and issue time.

**Returns**  service holds the current stored code ID of tickets+255. rawData is a 64-byte hex payload containing the 32-byte public-key commitment followed by the 32-byte digest of the signed statement.

## GraphQL types

### AccountNumber

`scalar AccountNumber`

Identity scalar for a Psibase account in the node query schema.

**Returns**  Interpret the result with the Psibase account codec. The Tickets client plugin resolves these identities to account names for display.

### Desk

`type Desk { events: [Event!]! tickets: [Ticket!]! listings: [Listing!]! ushers: [Usher!]! stats: [Stats!]! }`

A page of event inventory and activity visible to the current session.

**Returns**  events and listings are public. tickets contains owned and incoming NFTs, ushers contains relevant appointments and stats contains the organizer’s admission totals. The plugin also supplies me, empty when signed out.

### Event

`type Event { id: UInt64! organizer: AccountNumber! title: String! venue: String! zone: String! starts: Int! ends: Int! sale: Int! capacity: Int! issued: Int! revision: UInt64! prices: [Price!]! }`

Published event and current primary inventory. Fetch the Markdown body separately using id and revision.

**Returns**  Use title, venue, organizer and zone for display. Compare Unix seconds against sale, starts and ends. Remaining primary inventory is capacity minus issued. Each entry in prices buys one ticket.

### Listing

`type Listing { id: Int! event: UInt64! seller: AccountNumber! revision: UInt64! prices: [Price!]! }`

Public terms for an individual resale offer.

**Returns**  Use id for the NFT, event for the parent event, seller for the payee and revision to detect a changed offer. Choose one price and submit its exact token and amount.

### Price

`type Price { token: Int! amount: UInt64! }`

A payment alternative in the node’s event or resale listing.

**Returns**  token identifies the asset. amount counts its smallest units. Keep that integer for checkout and use the token’s precision only when formatting for display.

```
{"token": 1, "amount": 1250}
```

### Receipt

`type Receipt { event: UInt64! id: Int! usher: AccountNumber! scan: UInt64! used: Int! block: Int! }`

A query result visible to the account that successfully checked in the guest.

**Returns**  Confirm event, id, usher and scan against your own request. used gives the chain time in Unix seconds. block gives the block number in which admission was recorded.

```
{"event": 7, "id": 101, "usher": "door", "scan": 309, "used": 2000000034, "block": 8123}
```

### Scan

`type Scan { event: UInt64! id: Int! revision: UInt64! key: [Int!]! context: [Int!]! used: Int! eligible: Boolean! }`

Admission data visible to an assigned usher. It allows the scanner to reconstruct the signed statement without taking possession of the holder’s private key.

**Returns**  event and id identify the ticket and revision versions its binding. key and context are byte arrays. used is zero before entry. eligible means unused, unoffered and bound with two 32-byte digests. consume separately checks the time window and proof.

### Stats

`type Stats { event: UInt64! admitted: Int! }`

Organizer-only attendance total for an event.

**Returns**  event is the event ID. admitted counts successful entries, including those recorded by other ushers. It can be smaller than issued even for a sold-out event.

```
{"event": 7, "admitted": 12}
```

### Ticket

`type Ticket { id: Int! event: UInt64! serial: Int! owner: AccountNumber! offered: AccountNumber revision: UInt64! key: [Int!]! context: [Int!]! used: Int! }`

A ticket the current user owns or has been offered. A pending recipient can inspect the offer before accepting it.

**Returns**  id is the NFT number, serial the issue number within event and owner the current holder. offered is nullable on the node. revision versions the pass. key and context are byte arrays withheld from incoming recipients. used is zero or the Unix second of admission.

### UInt64

`scalar UInt64`

Unsigned 64-bit integer for event IDs, revisions, base-unit amounts and scan IDs.

**Returns**  Values range from 0 through 18446744073709551615. Preserve precision with the generated client type or a lossless integer representation. JavaScript Number cannot represent every value.

### Usher

`type Usher { event: UInt64! account: AccountNumber! }`

One active appointment for an event.

**Returns**  event identifies the event and account the authorized usher. For pagination, the client plugin also supplies the numeric account cursor as number.

```
{"event": 7, "account": "door"}
```

### Quote

`type Quote { token: Int! amount: UInt64! label: String! precision: Int! }`

A ticket price enriched by the client plugin with Wallet formatting information.

**Returns**  token and amount are the exact checkout inputs. label and precision describe display units. If metadata is unavailable the client labels the amount in base units with precision 0.

```
{"token": 1, "amount": 1250, "label": "Example", "precision": 2}
```

### Token

`type Token { id: Int! label: String! precision: Int! }`

Token metadata obtained by the Tickets client plugin from Wallet.

**Returns**  id is the numeric token ID, label the current display name and precision the number of decimal places. Show 1250 base units as 12.50 for precision 2.

## Schema versions

The paired JSON reference is in `docs/api-reference.json`. Each entry is associated with a specific schema digest. Edit the descriptions alongside any API change, then rebuild and verify the release.
