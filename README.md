# Tickets

Create events, sell NFT tickets in one or more tokens, transfer or resell them and check guests in with signed, expiring QR codes. The guest can prepare their phone before going offline in a compatible Home installation. The Usher needs a network connection to confirm each admission.

## Run this checkout’s tests

In a version of PsiDE with the **Tests** view, choose **Open from GitHub** and enter **gofractally/tickets**. On Mac, choose **Clone with Git**. From the editor, open **Tests**, select this checkout under **Workspace** and choose **Run all**. Choose **Discover** to run an individual suite or case. PsiDE reads [the test manifest](tests/pside.json) and the tests from this checkout. No example bundle or deployment is required.

Run all checks to exercise the browser cases and local chain scenarios. The scenarios use the SDK’s pinned service Wasm. Run the Home tests below to exercise an edited service build.

## Open in PsiDE

Select **Open → Open from GitHub**, find **gofractally/tickets**, choose a branch and select **Open as new project**. You can also open a local checkout of [Tickets](https://github.com/gofractally/tickets). The project uses the PsiDE SDK identified by `pside.lock`. The SDK supplies the compiler, locked crates and Psibase libraries. The repository includes the app's own source, interface locks, tests and store assets.

Choose **Build** to compile the selected ledger, shared services, client plugin, terminal view, schemas, React page and four PQL queries. The preview uses a local test chain. **Test chain** runs the scripted scenarios in a separate chain. See [the script guide](tests/README.md) to change an actor, test a refusal, or compare a PQL answer in the browser and psidk.

## Compare Rust and C++

Choose **Services** in Application View. Open `services/tickets.rs` and `services/tickets.cpp` to compare the same nine ledger actions. Select **Rust** or **C++** and build. This changes `implementation` in `pside.json`, which also selects the implementation for psidk. Both source trees are included in every snapshot. One ledger is installed as @tickets in each preview. Changing the service starts a fresh test ledger.

The SDK compiles the C++23 ledger with Clang and wasm-ld in Wasm. The PSIO declarations in `services/tickets.hpp` define the service and its tables. The code in `services/tickets.cpp` calls Tokens and NFT directly with typed C++ wrappers. Compile-time checks compare those wrappers with the methods pinned in `dependencies.lock`. The C++ table layout matches `services/tickets_tables.rs`, so both ledgers work with the same Rust query service, admission verifier, client plugin, CLI and React interface. The files under `shared/` hold the public Rust types and API.

Use **Test UI** to exercise a build in a supported preview. The **Test chain** scripts use a separate reference fixture. For a terminal comparison, select each implementation in turn, build into distinct folders and verify each independently. The two languages compile to different ledger binaries.

## Check Home support

The real Home bundled with this Psibase revision does not provide the Tickets pass broker. Use a compatible Home to save a pass and show or scan a code. A purchase can succeed without an entry key. It does not enable offline entry. A simulated broker in the preview is only a test fixture. An owner can cancel a pending transfer or resale with the NFT service’s `uncredit` action through an authorized client. This NFT plugin cannot cancel offers within Tickets.

## Test the full browser flow

In the Home frame, start with @bob, open Winter market and buy a ticket. Approve the payment in Wallet. NFT acceptance is part of the same transaction. Show the code and close it. Change to @door, choose Check in, open Winter market and use Start camera to select the saved QR. Scan it again to check rejection. @alice hosts the example and can assign more Ushers. Use @carol and @other for accepting transfers and buying resales. Each starts with 100.00 of token #1. **Reset** creates a new chain and deletes local test passes. Closing the editor also discards the chain.

**Test UI** runs `tests/home.json` on a clean local chain. It can approve only the simulated dialogs in this preview. The separate **Test chain** uses `tests/chain.json` for the portable service checks.

## Open and save the source

Expand **Services** and choose **tickets.rs** to edit the event ledger. Select **Editor settings → Key bindings → Vim** for modal editing. **Git** records a local snapshot. **Source** exports the entire working tree, including both implementations. **Release ZIP** includes the built website, listing, service and client modules and the full project snapshot in `source/`. Check for private data before sharing.

The App Store profile and repository link are in `release/profile.json`. The listing and screenshots are in `release/appstore/`. The manifest is `release/psibase.json`. These files are inputs to the release. The compiler generates the Wasm modules and schemas.

## Follow a purchase

1. Open `ui/Events.tsx` to inspect the offer, then `ui/lib/plugin.ts` for the typed arguments. The page sends the purchase to the Tickets client plugin.
2. Read `client/tickets_plugin.rs` to follow the shared transaction through Wallet, NFT, Tickets and admission key registration. The interface is in `shared/tickets_api.rs`.
3. Open `services/tickets.rs` for prices, inventory, settlement and the NFT callback. `shared/tickets_types.rs` defines the values and events shared with clients. `services/tickets_query.rs` handles private reads.
4. Follow `client/tickets_node.rs` for the prepared node requests and `client/tickets_picture.rs` for the live view. The React subscription lives in `ui/lib/live.ts`. In a release ZIP, compare the plugin schema in `schema/schema.graphql` with the service schema in `schema/node.graphql`.
5. Open `client/tickets_pass.rs` for QR validation and `services/verify_tkt.rs` for the proof service. See `tests/tickets.rs`, `tests/audit.rs` and `tests/live.rs` for native checks. The clpsi view is in `cli/tickets_cli.rs`.

## Run an edited service

In `services/tickets.rs`, find `let data = Event {`. Add the following line just before it, build again and start a fresh sample chain.

```rust
let title = format!("Local Rust · {}", title);
```

Look for **Local Rust · Winter market** in Home. Remove the line before running the unmodified UI script. The preview is local to this tab. Only the preview and **Test UI** run your recompiled services. **Test chain** keeps a separate, frozen set of service binaries and a native reference.

## Build inputs

The SDK compiles the chosen ledger, query service, validator, client plugin and terminal view from source. It extracts service schemas and generates the PQL types from separate client and node schemas. Keep those artifacts outside the source tree.

In the generated app folder, `psibase.json` maps `server/tickets.wasm` to `""`, `server/tickets-query.wasm` to `"+1"` and `server/tickets-validate.wasm` to `"+255"`. Every server module has its raw `.schema.json` beside it. The client supplies the validator account and proof. The host resolves its current stored code ID. Each ledger verifies the matching claim against the current ticket, event, usher and timestamp.

## Repeat a release build

In PsiDE, choose **Build** and verify the release ZIP. For a terminal build, run the following from the project root with the matching PsiSDK and a new output directory.

```sh
psidk build . --out ../release-build --profile release --clean
psidk verify ../release-build --report json
```

`pside.lock` identifies the compiler profile by digest. Keep it with the project. If a lock differs, install the matching SDK or review an intentional migration before changing it. Inspect all files under `source/` before sharing a release. The source snapshot is public and must contain everything needed for a clean rebuild. Git history is optional.
