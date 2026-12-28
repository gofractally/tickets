# Working on Tickets

Start with `pside.json`, `pside.lock`, `dependencies.lock` and the source `release/psibase.json`. Check the lock before changing layout. Inspect declared APIs in the SDK and confirm the target network provides them. Build from the project folder with `psidk build . --out ../tickets-release --profile release` and `psidk verify ../tickets-release`, or use PsiDE and its ZIP verifier.

- The Home iframe already shows the app name, network and signed-in account. Begin with the task. Show the payer, recipient and exact token units on confirmation. Use strict TypeScript, typed plugin methods, prepared PQL and scoped LiveQuery subscriptions. Reset subscriptions on account changes. Fetch the brochure on demand.
- Keep the Rust and C++ ledgers compatible at the action, event and table level. Verify both independently with the shared Rust query service, client plugin, CLI and validator. Keep authoritative state and payment checks on chain. Test unauthorized access, changed prices, replay, ownership transfer and stale proofs.
- Submit purchase, Wallet payment and NFT acceptance together. The pinned NFT client offers and accepts assets. Explain owner-only cancellation through NFT’s uncredit action before listing. The ticket ID must remain stable during approval.
- Check the app folder’s code map for `tickets`, `tickets+1` and `tickets+255` and each adjacent raw schema. Use the validator's current stored code ID. Never trust a client-supplied checker or expose a private key in a QR code, project, log or release.
- Verify a fresh signed admission and replay refusal on the target chain. Keep the simulated Home pass broker separate from actual host support. A purchase without an entry key must never be described as ready offline. Report missing capabilities and untested workflows.
- Review the full release and the public snapshot before publishing. A clean byte comparison establishes reproducibility for the selected SDK.
