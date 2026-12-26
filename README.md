# Tickets

Create events, sell NFT tickets in one or more tokens, transfer or resell them and check guests in with signed, expiring QR codes. The guest can prepare their phone before going offline. The Usher needs a network connection to confirm each admission.

## Run this checkout’s tests

In a version of PsiDE with the **Tests** view, choose **Open from GitHub** and enter **gofractally/tickets**. On Mac, choose **Clone with Git**. From the editor, open **Tests**, select this checkout under **Workspace** and choose **Run all**. Choose **Discover** to run an individual suite or case. PsiDE reads [the test manifest](tests/pside.json) and the tests from this checkout. No example bundle or deployment is required.

Run all checks to exercise 16 browser cases plus 31 steps in two local chain scenarios. The scenarios use the SDK’s pinned service Wasm. Run the Home tests below to exercise an edited service build.

## Open in PsiDE

Select **Open → Open from GitHub**, find **gofractally/tickets**, choose a branch and select **Open as new project**. You can also open a local checkout of [Tickets](https://github.com/gofractally/tickets). The project uses the PsiDE SDK identified by `pside.lock`. The SDK supplies the compiler, locked crates and Psibase libraries. The repository includes the app's own source, interface locks, tests and store assets.

Choose **Build** to compile the selected ledger, shared services, client plugin, terminal view, schemas, React page and four PQL queries. The preview uses a local test chain. **Test chain** runs the scripted scenarios in a separate chain. See [the script guide](tests/README.md) to change an actor, test a refusal, or compare a PQL answer in the browser and clpsi.

## Compare Rust and C++

Choose **Services** in Application View. Open `services/tickets.rs` and `services/tickets.cpp` to compare the same nine ledger actions. Select **Rust** or **C++** and build. This changes `implementation` in `pside.json`, which also selects the implementation for clpsi. Both source trees are included in every snapshot. One ledger is installed as @tickets in each preview. Changing the service starts a fresh test ledger.

The SDK compiles the C++23 ledger with Clang and wasm-ld in Wasm. The PSIO declarations in `services/tickets.hpp` define the service and its tables. The code in `services/tickets.cpp` calls Tokens and NFT directly with typed C++ wrappers. Compile-time checks compare those wrappers with the methods pinned in `dependencies.lock`. The C++ table layout matches `services/tickets_tables.rs`, so both ledgers work with the same Rust query service, admission verifier, client plugin, CLI and React interface. The files under `shared/` hold the public Rust types and API.

Use **Run UI test** in each preview to test your edited build. The **Test chain** reference scripts use the SDK's installed fixture. To compare your compiled services against the reference transactions, save the two clpsi build directories and run `node test/tickets-parity.mjs ../rust-release ../cpp-release` from the SDK.

## Test the full browser flow

In the Home frame, start with @bob, open Winter market and buy a ticket. Approve the NFT receipt and payment. Show the code and close it. Change to @door, choose Check in, open Winter market and use Start camera to select the saved QR. Scan it again to check rejection. @alice hosts the example and can assign more Ushers. Use @carol and @other for accepting transfers and buying resales. Each starts with 100.00 of token #1. **Reset** creates a new chain and deletes local test passes. Closing the editor also discards the chain.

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

The SDK resolves the eight locked package manifests, compiles the local Rust code with Wasm procedural macros and generates the schemas from Rust types. It rebuilds the API with those schema bytes before compiling the client and CLI. The release includes five Wasm files with embedded schema records and ten separately addressable schema files. Those files are generated during compilation. Leave them out of the project. The React build uses the generated plugin schema to type-check the queries.

Editing dependencies or adding build scripts requires a different SDK profile. This project is designed for the trusted PsiDE SDK. The locked dependencies, including external Psibase APIs, are in that SDK. Keep the project’s `pside.lock` when exporting or importing it. No Git checkout is required.

Run the following commands from the repository root with Node 22.13+ and `SDK` set to the absolute path to the matching PsiDE SDK. Choose a new output folder for each build.

```sh
"$SDK/bin/clpsi" pside build . --out ../tickets-release --sdk "$SDK" --clean
"$SDK/bin/clpsi" pside verify ../tickets-release --sdk "$SDK" --report json
```

To validate exactly what you exported, give **Verify → Release ZIP** or the terminal verifier that ZIP. Reproducibility applies to this particular SDK and release. Deploying server code, upgrading a live chain and authorizing real transactions are separate operations.
