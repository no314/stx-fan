# Zero to Signing

Built based on feedback from Alex Miller (add links to docs and style like Labs dapps) and Diwaker (need for better overall picture of where you are in the process) after using the stx.fan/signer dapps.

One page that takes a Stacks signer operator from nothing to a registered, staked, signing signer. As much of the complexity as possible from the prior dapps has been taken out. Where we can we make choices for the user and prefill info while still providing options to change things.

**How it was built.** Claude plus three skills: two architecture skills, one design skill, and a one page PRD. Static Vite build, no backend, the wallet signs.

**Why this is the way to prototype Stacks apps.** Everything is pinned and bundled, nothing to operate: any static host serves it, keys stay in the wallet, the chain does the rest.

**Details we like.**

- The URL is the state: network, your signer-manager contract, and the API node all live in the address bar. Reload and you are back where you were; share the link and someone else sees the same flow; swap the api parameter to read from your own node.
- Post-conditions done right from the start: every transaction is deny mode, with exactly the conditions the call needs and nothing more, even on testnet.
- BNSv2 built in: if your address has a name, the app shows it after connecting instead of the address.
- Contract identity by structure hash: the bundled sources are checked against pinned structure hashes (SIP-043 identicons next!), and reformatting the code does not change the hash.

## Reference v2 (2026-12-15)

The default deploy option is the Stacks Labs reference signer-manager v2, built from
stacks-core commit 4fea45dc49c981c416243198ecae77c4bc20e785 (PR 7922, the post-audit
revision). Deployed: mainnet SP1HQ49H7EQ42SFJYVHRM3T7JBW2GWTG98M53JHC1.signer-manager-v2
(structure hash 3c04891ad12d69a260ba5c6c0a4dcb0e071a5d51f7a93fc5b6a73d8fbab8c9d6),
testnet ST1HQ49H7EQ42SFJYVHRM3T7JBW2GWTG98Q0EC0GM.signer-manager-v2 (structure hash
2a74d79300b1150c267577bad2c77c42117a7b5387bc59f5eb7e7d4057df7201). Max 500 stays a
second option; the v1 reference, the Xverse early reference, Planbetter and the earlier
testnet variant are recognized when pasted. history.html carries the lineage table.
Step 4 reads the v2 fee state from chain (fees-bips var, get-max-fees-bips) on demand
and offers set-max-fees beside update-fees.

## Verify (2026-12-15)

`npm run verify` runs, in order: the Vite build, the pure domain tests
(`tests/domain.test.mjs` over `src/domain.js`, Node only), the structure hash
assertions (`scripts/verify-hashes.mjs`), and the browser harness against `dist/`
(`scripts/verify-app.mjs`, 172 checks). `src/domain.js` holds everything the app
computes with and nothing it talks to: contract identity, record shape, naming,
amounts, fee range rules, grant shape, cycle position. `core.jsx` re-exports it, so
components import from core as before. The step panels live one per file under
`src/steps/` with `steps.jsx` as the re-export surface; the harness is
`scripts/harness/setup.mjs` plus eight ordered section files, with the closing
assertions in `scripts/verify-app.mjs`. App-specific style recipes sit in one marked
block at the tail of `src/styles/app.css`; inline styles are reserved for computed
geometry.
