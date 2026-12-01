// Data for the skills evolution page. Side-effect free so the harness can import it in Node.
// Word counts are the body after the frontmatter, measured 2026-10-19 on the published files.
// Change entries are classified by reading each pair of published versions paragraph by paragraph;
// the v2 to v3 entries come from the merge ledger (skills-ledger.md, 2026-10-19).

export const CONCEPTS = [
  { id: "apps", label: "zero_to apps", sub: "the apps on stx.fan", kind: "source" },
  { id: "capture", label: "zero-to-capture", sub: "one handoff per build", kind: "process" },
  { id: "merge", label: "zero-to-merge", sub: "ledger and proposals", kind: "process" },
  { id: "static-first-architecture", label: "static-first-architecture", sub: "build, imports, harness", kind: "skill" },
  { id: "stacks-dapp-architecture", label: "stacks-dapp-architecture", sub: "tier, wallets, windows", kind: "skill" },
  { id: "stacks-labs-dapp-design", label: "stacks-labs-dapp-design", sub: "look, layout, voice", kind: "skill" },
  { id: "prd", label: "PRD", sub: "one page per app", kind: "input" },
  { id: "writing", label: "writing-rules", sub: "the floor for all text", kind: "external" },
  { id: "candidates", label: "candidates", sub: "rules seen in one app", kind: "store" },
  { id: "references", label: "reference files", sub: "facts, stories, assets", kind: "store" }
];

// Propositions: concept, linking phrase, concept. Each is a sentence when read left to right.
export const LINKS = [
  { from: "apps", phrase: "are built with", to: "static-first-architecture" },
  { from: "apps", phrase: "are built with", to: "stacks-dapp-architecture" },
  { from: "apps", phrase: "are built with", to: "stacks-labs-dapp-design" },
  { from: "prd", phrase: "supplies product behavior to", to: "apps" },
  { from: "apps", phrase: "write learnings into", to: "capture" },
  { from: "capture", phrase: "feeds", to: "merge" },
  { from: "merge", phrase: "proposes the next version of", to: "static-first-architecture" },
  { from: "merge", phrase: "proposes the next version of", to: "stacks-dapp-architecture" },
  { from: "merge", phrase: "proposes the next version of", to: "stacks-labs-dapp-design" },
  { from: "merge", phrase: "parks single-app rules in", to: "candidates" },
  { from: "merge", phrase: "moves numbers and stories to", to: "references" },
  { from: "stacks-labs-dapp-design", phrase: "defers every writing ban to", to: "writing" },
  { from: "stacks-dapp-architecture", phrase: "owns the URL contract and the window math for", to: "stacks-labs-dapp-design" },
  { from: "static-first-architecture", phrase: "owns the harness and the storage model for", to: "stacks-dapp-architecture" }
];

// Where each kind of rule lives after v3. One owner per rule; the other skills point.
export const OWNERSHIP = [
  { topic: "Build, dependencies, fixtures and the harness", owner: "static-first-architecture" },
  { topic: "URL as state and the zero-persistence fork", owner: "static-first-architecture" },
  { topic: "Security tier, wallet capability, post-conditions", owner: "stacks-dapp-architecture" },
  { topic: "Reads, the ?api= contract, network identity", owner: "stacks-dapp-architecture" },
  { topic: "Window derivation, boundary tests, the submit guard", owner: "stacks-dapp-architecture" },
  { topic: "Window geometry on screen", owner: "stacks-labs-dapp-design" },
  { topic: "Foundations, surface system, step rail, non-flow pages", owner: "stacks-labs-dapp-design" },
  { topic: "Copy per element, numbers and live data", owner: "stacks-labs-dapp-design" },
  { topic: "Em dashes, filler, hype and the rest of the floor", owner: "writing-rules" }
];

const V3_HANDOFFS = "The merge of 2026-10-19 read ten handoffs: three from September and the most recent October handoff of each app. Those apps are gas swap, deposit recovery, BNS, BNS Lookup, claiming, homepage and tax export.";

export const SKILLS = [
  {
    id: "static-first-architecture",
    title: "static-first-architecture",
    owns: "The static build, dependencies, state without a backend, the pure domain layer and the offline harness.",
    versions: [
      { id: "original", label: "Original", when: "Before Signer Sidekick", date: null, words: 912,
        file: "zt_skill-static-first-architecture.original.md",
        summary: "The architecture ladder, data tiers, WASM packaging, escalation triggers and security boundaries. Written before any zero_to app.",
        sections: [["Architecture ladder", 210], ["Data tiers", 89], ["WASM data for remote reads", 126], ["Escalation triggers", 114], ["Security boundaries", 133], ["Implement and verify", 103]] },
      { id: "revised", label: "Revised", when: "After Signer Sidekick", date: null, words: 1312,
        file: "zt_skill-static-first-architecture.revised.md",
        summary: "Dependencies become part of the artifact and the URL becomes the session. The first build taught both.",
        sections: [["Architecture ladder", 210], ["Dependencies are part of the artifact", 276], ["State without a backend", 46], ["Data tiers", 89], ["WASM data for remote reads", 126], ["Escalation triggers", 114], ["Security boundaries", 133], ["Implement and verify", 169]] },
      { id: "v1", label: "zero_to v1", when: "First zero_to builds", date: null, words: 1312,
        file: "zt_skill-static-first-architecture.zero_to-v1.md",
        summary: "Byte-identical to Revised in the body. The static-first lessons settled one version earlier than the dApp ones.",
        sections: [["Architecture ladder", 210], ["Dependencies are part of the artifact", 276], ["State without a backend", 46], ["Data tiers", 89], ["WASM data for remote reads", 126], ["Escalation triggers", 114], ["Security boundaries", 133], ["Implement and verify", 169]] },
      { id: "v2", label: "zero_to v2", when: "Merged from three handoffs", date: "2026-09-05", words: 3284,
        file: "zt_skill-static-first-architecture.zero_to-v2.md",
        summary: "Copy-by-path, test-first for the pure domain layer and the offline harness as the center of regression. The body more than doubled.",
        sections: [["Start by copying", 405], ["Architecture ladder", 315], ["Dependencies are part of the artifact", 465], ["State without a backend", 118], ["Data tiers", 89], ["WASM data for remote reads", 126], ["Escalation triggers", 131], ["Security boundaries", 130], ["Test-first for the pure domain layer", 433], ["The offline harness", 649], ["Implement and verify", 252]] },
      { id: "v3", label: "zero_to v3", when: "Merged from ten handoffs", date: "2026-10-19", words: 2386,
        file: "zt_skill-static-first-architecture.zero_to-v3.md",
        summary: "Every rule names the apps it was seen in. Copy-by-path, stories and facts moved to reference files; single-app rules wait in a candidates section.",
        sections: [["Architecture ladder", 193], ["Dependencies are part of the artifact", 192], ["State without a backend", 186], ["Data tiers and remote WASM reads", 130], ["Escalation triggers", 102], ["Security boundaries", 76], ["Test-first for the pure domain layer", 246], ["The offline harness", 436], ["Implement and verify", 185], ["Candidates", 382]] }
    ],
    transitions: [
      { from: "original", to: "revised", title: "What one build taught",
        intro: "Signer Sidekick, the first app, loaded its libraries from a CDN and kept its state in memory. Both broke in use.",
        changes: [
          { kind: "added", text: "Dependencies are part of the artifact. Vendor and pin what you ship, with exact versions including transitive ones. A CDN is allowed only with a pinned local fallback. Version every bundle." },
          { kind: "added", text: "State without a backend: the URL is the session. User-selectable state goes in the query, never secrets." },
          { kind: "added", text: "Confirm the built artifact runs. A resolvable dependency graph proves nothing about runtime." },
          { kind: "kept", text: "The ladder, data tiers, WASM packaging, escalation triggers and security boundaries carried over unchanged." }
        ] },
      { from: "revised", to: "v1", title: "No change",
        intro: "The body is byte-identical to Revised; only the frontmatter quoting differs. Zero to Signing, Zero to Claiming and sBTC Deposit Recovery were built with this text.",
        changes: [
          { kind: "kept", text: "Every section carried over unchanged." }
        ] },
      { from: "v1", to: "v2", title: "Three handoffs merged",
        intro: "The 2026-09-05 merge read the Zero to Signing, Zero to Claiming and sBTC Deposit Recovery handoffs. The body grew from 1,312 to 3,284 words.",
        changes: [
          { kind: "added", text: "Start by copying: a list of files in three apps to copy by path. It assumed the apps live on one machine." },
          { kind: "added", text: "Test-first for the pure domain layer: failing Node tests before code, node --test as the runner, the browser harness test-after." },
          { kind: "added", text: "The offline harness became the center of regression. It covers fixtures with real principals, golden fixtures recorded before a fix, and fixture mode behind a URL flag. It also covers worker counting, mechanized house rules, committed screenshots and live smoke tests." },
          { kind: "added", text: "Vendoring is load-bearing for correctness when registry versions lack the semantics an app needs. Exact pins with no ranges became a default." },
          { kind: "added", text: "The zero-persistence case: when every result recomputes from the URL, browser storage is banned." },
          { kind: "added", text: "Deploy the contents of dist only, and only the current files." },
          { kind: "reworded", text: "The rung 1 argument gained a story: a server-side advisory could not apply to a static dist." },
          { kind: "kept", text: "The ladder, data tiers, WASM packaging, escalation triggers and security boundaries stayed, with em dashes removed." }
        ] },
      { from: "v2", to: "v3", title: "Ten handoffs merged against a ledger",
        intro: V3_HANDOFFS + " The merge built a ledger with one row per rule. The body kept only rules confirmed by two app shapes or by a fund-loss failure mode. The body fell from 3,284 to 2,386 words, 382 of them candidates.",
        changes: [
          { kind: "added", text: "Every rule carries the apps it was observed in and a scope tag, so the next merge can count without rebuilding the ledger." },
          { kind: "added", text: "The persistence fork is stated. A result that recomputes in under a second gets zero persistence. A result that costs minutes of a shared API budget gets an IndexedDB device cache (tax export)." },
          { kind: "added", text: "Two interception styles, two error rules: route interception answers errors as 200 bodies; an injected fetch answers real statuses (gas swap, tax export)." },
          { kind: "added", text: "Stub a wallet at the request boundary so the harness compares post-condition wire hex (BNS, gas swap). Inject the clock or the replay rots by date (homepage, tax export). Never write counts in prose next to code (three stale READMEs)." },
          { kind: "added", text: "Step 0 of Implement and verify: open the running handoff file with zero-to-capture before any code." },
          { kind: "reference", text: "Start by copying moved to references/scaffold.md with the note that the paths assume one machine. Harness mechanics (launch flags, fixture objects, worker counting, CI) went with it." },
          { kind: "reference", text: "Every incident story moved to references/incidents.md; dependency and hosting facts (pins, exports maps, Jekyll, the advisory) to references/constants.md." },
          { kind: "candidate", text: "Fifteen single-app rules wait in the candidates section. The first seven are the lazy-import reload catch, URL alias parameters, staged-loader prerequisites, bundle hash per release, record migration, icon-font weight and dist-wide greps. The next four are tautology checks, expected error counts, Node-importable data modules and hand-edited folder lists. The last four are relative data paths, rung 1 price tables, MIT notices and device cache details." },
          { kind: "moved", text: "The ?api= contract and parameter order now live in stacks-dapp-architecture; the persistence anchor in its Invariants; the writing bans in writing-rules. This skill points by section name." },
          { kind: "reworded", text: "Every generic section stayed and lost words: the ladder, data tiers, WASM packaging, escalation triggers, security boundaries." }
        ] }
    ]
  },
  {
    id: "stacks-dapp-architecture",
    title: "stacks-dapp-architecture",
    owns: "The security tier, wallet capability, post-conditions, reads from the public API, network identity and validity windows.",
    versions: [
      { id: "original", label: "Original", when: "Before Signer Sidekick", date: null, words: 1463,
        file: "zt_skill-stacks-dapp-architecture.original.md",
        summary: "Why a dApp needs no backend of its own, the four security tiers, the invariants and the playground-to-production guard.",
        sections: [["Scope and relationship to static-first", 139], ["Why a dApp usually needs no backend", 276], ["Reads", 103], ["WASM in a dApp", 84], ["Security tiers", 547], ["The playground-to-production guard", 274]] },
      { id: "revised", label: "Revised", when: "After Signer Sidekick", date: null, words: 2631,
        file: "zt_skill-stacks-dapp-architecture.revised.md",
        summary: "Wallet capability joins the security model, source verification gets a structure hash over the token stream, reads get fallbacks, networks get pinned.",
        sections: [["Scope", 178], ["Why a dApp usually needs no backend", 284], ["Reads and the public API", 262], ["WASM in a dApp", 96], ["Wallet capability", 315], ["Security tiers", 850], ["Network identity", 261], ["The playground-to-production guard", 317]] },
      { id: "v1", label: "zero_to v1", when: "First zero_to builds", date: null, words: 3230,
        file: "zt_skill-stacks-dapp-architecture.zero_to-v1.md",
        summary: "The three-tier wallet selector, inherited constants are not pinned constants, and transaction validity windows.",
        sections: [["Scope", 178], ["Why a dApp usually needs no backend", 284], ["Reads and the public API", 306], ["WASM in a dApp", 96], ["Wallet capability", 557], ["Security tiers", 850], ["Network identity", 397], ["Transaction validity windows", 173], ["The playground-to-production guard", 317]] },
      { id: "v2", label: "zero_to v2", when: "Merged from three handoffs", date: "2026-09-05", words: 5564,
        file: "zt_skill-stacks-dapp-architecture.zero_to-v2.md",
        summary: "Read resilience, the batch reader, contract families, the three-way post-condition fork, the no-wallet tier 2 and a page of constants. The largest version.",
        sections: [["Scope", 173], ["Start by copying", 342], ["Why a dApp usually needs no backend", 309], ["Reads and the public API", 1400], ["WASM in a dApp", 95], ["Wallet capability", 641], ["Security tiers", 1380], ["Network identity", 388], ["Transaction validity windows", 229], ["The playground-to-production guard", 360], ["Reference constants", 159]] },
      { id: "v3", label: "zero_to v3", when: "Merged from ten handoffs", date: "2026-10-19", words: 2552,
        file: "zt_skill-stacks-dapp-architecture.zero_to-v3.md",
        summary: "Less than half the size. Constants, wallet observations and stories moved to dated reference files; the batch reader and the anti-phishing statement became candidates.",
        sections: [["Why a dApp usually needs no backend", 86], ["Reads", 451], ["Contract families and source verification", 210], ["Wallet capability", 239], ["Security tiers", 512], ["Network identity", 134], ["Transaction validity windows", 130], ["The playground-to-production guard", 138], ["Candidates", 415]] }
    ],
    transitions: [
      { from: "original", to: "revised", title: "What one build taught",
        intro: "Signer Sidekick met a wallet that dropped post-conditions, a rate limit that looked like a CORS error, and a testnet reset.",
        changes: [
          { kind: "added", text: "Wallet capability is part of the security model. Verify post-condition enforcement against the wallet's behavior and refuse wallets that drop them. Build your own selector when the library cannot show a blocked wallet." },
          { kind: "added", text: "The public API is a dependency with failure modes. Rate limits surface as CORS errors. The skill adds fallback providers, a read-node override for operators and the indexer as the narrow backend trigger." },
          { kind: "added", text: "Source verification gained its own section. A raw hash and a light canonical hash both mislead; a structure hash over the token stream does not. Clarity's contract-hash? is a different algorithm." },
          { kind: "added", text: "Network identity is pinned per network: name, chain id, boot principals and read API. A testnet reset keeps the chain id and wipes chainstate. Distinguish wrong network from not yet activated." },
          { kind: "reworded", text: "Post-conditions must mirror the real asset flow, not only carry explicit amounts. Contract identity means the source, not only the address." },
          { kind: "kept", text: "Backend reasoning, tiers, invariants and the promotion guard carried over." }
        ] },
      { from: "revised", to: "v1", title: "The first three apps",
        intro: "Zero to Signing shipped a blocked-wallet page and a cycle bar. A ported network block signed every transaction with a retired chain id.",
        changes: [
          { kind: "added", text: "The three-tier wallet selector: verified, offered untested, blocked, over the full known-wallet catalog, with install links and the provider id pinned before connect." },
          { kind: "added", text: "Inherited constants are not pinned constants: re-verify every network identifier before the first signing test. The story: chain id 0x80000005 from a retired testnet." },
          { kind: "added", text: "Transaction validity windows: show the chain position, guard the submit path on a fresh read, block with an explanation before signing." },
          { kind: "kept", text: "Everything else carried over unchanged." }
        ] },
      { from: "v1", to: "v2", title: "Three handoffs merged",
        intro: "Zero to Claiming's read-heavy build and sBTC Deposit Recovery's no-wallet build drove most of the growth. The body went from 3,230 to 5,564 words.",
        changes: [
          { kind: "added", text: "Start by copying: lib.js, the vendored bundles, the blocked-wallet page, chain.js, shape detection, the claim-helper project and clients.js, by path." },
          { kind: "added", text: "Read resilience: the Hiro budget is per minute and one gate guards every read. Never cache a transient failure. A failed read with a legal zero renders as unavailable, and a cached upstream needs a cache-buster." },
          { kind: "added", text: "Print events and indexer state answer different questions. The on-chain batch reader chunks and probes. Contract families share a name but not an interface. Lookup-and-verify comes before search." },
          { kind: "added", text: "Tier 2 exists with no wallet, and anti-phishing by negative capability: a persistent header statement that the app never asks for a seed phrase." },
          { kind: "added", text: "The post-condition fork in three cases: the originator moves, nobody moves, another principal moves. Allow mode never appears." },
          { kind: "added", text: "Hash invariance under reformatting and helpers pinned by principal and structure hash stayed. So did the reader line in the UI and the window derivation from /v2/pox with the exclusive bound kept internal." },
          { kind: "added", text: "Reference constants: Hiro limits, read_count, pox-5 principals, cycle geometry, BNS-V2, cost datapoints, Emily CORS." },
          { kind: "kept", text: "Wallet capability, tiers, network identity and the guard stayed, with em dashes removed." }
        ] },
      { from: "v2", to: "v3", title: "Ten handoffs merged against a ledger",
        intro: V3_HANDOFFS + " Every app citation was verified against source. Where the source and the v2 text disagreed, the source won. The body fell from 5,564 to 2,552 words, 415 of them candidates.",
        changes: [
          { kind: "reworded", text: "The post-condition fork became one rule: name every movement under deny. Originator mode applies only where a movement cannot be named, such as a contract burning its own escrow (BNS). The condition code follows fill semantics (gas swap). Refuse to sign against a counterparty you cannot price (BNS)." },
          { kind: "added", text: "A txid identifies one attempt, not the intent (gas swap, deposit recovery). Outcome figures come from the chain, never the quote (gas swap, tax export). A read-only app needs no wallet bundle (three apps). Verified is per platform (Leather mobile). The key's plan sets the rate budget: read the header." },
          { kind: "added", text: "Windows derive both ends from the exact comparison operators in deployed source. The submit handler re-reads every value a condition depends on, price included (BNS)." },
          { kind: "added", text: "The persistence anchor is the first on-chain event whose loss would strand funds (signing, BNS). A standing authorization that moves nothing is unguarded by post-conditions; the copy says so (BNS)." },
          { kind: "candidate", text: "The anti-phishing header statement: three apps removed it by owner decision, one keeps it. The batch reader, its probe condition, lookup-and-verify, the dependency hold and fourteen tax-export and BNS findings wait as candidates." },
          { kind: "reference", text: "Reference constants moved to references/constants.md, dated, with the observed 50 requests per minute on a credited key beside the published 500. Wallet observations became a dated table in references/wallets.md. Stories went to references/incidents.md; copy-by-path and the batch-reader mechanics to references/scaffold.md." },
          { kind: "dropped", text: "The v2 probe function, the stale Hiro feature-request line and the claim that the harness asserts the cache-buster. The relay rules of the gas swap, ten entries outside all three skills." },
          { kind: "moved", text: "Display of a failed read and of which source answered now points to the design skill; the harness to static-first." },
          { kind: "kept", text: "Tiers, invariants, network identity and the promotion guard stayed whole and lost words." }
        ] }
    ]
  },
  {
    id: "stacks-labs-dapp-design",
    title: "stacks-labs-dapp-design",
    owns: "Foundations, the surface system, the step rail and non-flow pages, chain-timing geometry, copy per element, numbers and live data.",
    versions: [
      { id: "v1", label: "zero_to v1", when: "Extracted from Zero to Signing", date: null, words: 1692,
        file: "zt_skill-stacks-labs-dapp-design.zero_to-v1.md",
        summary: "The design system, the step-flow layout, the network accent swap and the closed surface system. Persistence conventions and the house voice. tokens.css, app.css and the fonts as assets.",
        sections: [["Division of labor", 79], ["Foundations", 221], ["Network accent swap", 60], ["Surface system", 88], ["The step-flow layout pattern", 357], ["State and persistence conventions", 205], ["Voice and copy", 283], ["Iconography", 23], ["Hard don'ts", 46], ["Building a new flow", 175]] },
      { id: "v2", label: "zero_to v2", when: "Merged from three handoffs", date: "2026-09-05", words: 3819,
        file: "zt_skill-stacks-labs-dapp-design.zero_to-v2.md",
        summary: "Chain-timing widget rules from a bar that lied, the blocked rail state, key-material detection and a dozen voice rules. The installed copy was later hand-edited to reference writing-rules and the copy inventory.",
        sections: [["Start by copying", 240], ["Division of labor", 85], ["Foundations", 272], ["Network accent swap", 73], ["Surface system", 175], ["The step-flow layout pattern", 634], ["Chain-timing widgets", 461], ["State and persistence conventions", 313], ["Inputs that could receive key material", 125], ["Voice and copy", 888], ["Iconography", 36], ["Hard don'ts", 66], ["Building a new flow", 272]] },
      { id: "v3", label: "zero_to v3", when: "Merged from ten handoffs", date: "2026-10-19", words: 2647,
        file: "zt_skill-stacks-labs-dapp-design.zero_to-v3.md",
        summary: "The step rail is one pattern on the foundations, not the canonical product. A non-flow page section, numbers and live data as their own section, and the corrected cycle bar in the shared assets.",
        sections: [["Division of labor", 67], ["Foundations", 200], ["Network accent swap", 52], ["Surface system", 124], ["The step-flow pattern", 267], ["Non-flow pages", 101], ["Chain-timing widgets", 153], ["State and resume", 109], ["Inputs that could receive key material", 99], ["Voice and copy", 348], ["Numbers and live data", 227], ["Iconography and hard don'ts", 52], ["Building a new flow or page", 158], ["Candidates", 406]] }
    ],
    transitions: [
      { from: "v1", to: "v2", title: "Three handoffs merged",
        intro: "The skill was extracted from Zero to Signing and then failed when applied back to it. The cycle bar it prescribed was wrong in four ways. The body went from 1,692 to 3,819 words.",
        changes: [
          { kind: "added", text: "Start by copying covers the stylesheets, the core, steps and app split, and the corrected cycle bar. It also covers the rail geometry checks, the marked app.css tail, the paste classifier and brand icons." },
          { kind: "added", text: "Chain-timing widgets floor and never round. The marker sits at the true position and a blocked window has geometry. Label the last block in the window, and never put absolutely positioned labels near each other. Tests at the boundary blocks come before the component." },
          { kind: "added", text: "The blocked rail state and visible skipped steps; the terminal step's Next steps section; the baseline assertion copied verbatim." },
          { kind: "added", text: "Inputs that could receive key material: detection against the real BIP39 wordlist, demanding a run of eight words." },
          { kind: "added", text: "Voice rules came from the builds. Verify every chain number, say what happens and when as two facts, and number every wait. State both sides of an asymmetry, stamp live figures, and show unavailable, never zero. Progress lines state the constraint, a zero is a plain zero, and the view says which source it used. Show the work before the conclusion. Anti-phishing chrome." },
          { kind: "added", text: "App-specific recipes are appended in one marked block, never interleaved. The zero-persistence case." },
          { kind: "reworded", text: "The skill flagged its own assets as wrong: components.md section 13 and the app.css cycle bar were marked superseded until the files were updated." }
        ] },
      { from: "v2", to: "v3", title: "Ten handoffs merged against a ledger",
        intro: V3_HANDOFFS + " Two pages with no rail (the homepage and BNS Lookup) and three apps that removed the no-key header line changed what the skill calls canonical. The body fell from 3,819 to 2,647 words, 406 of them candidates.",
        changes: [
          { kind: "reworded", text: "The foundations, surface system, header, footer, voice and don'ts are the core; the step rail is one pattern on top of them. The canonical-flow claim is gone." },
          { kind: "added", text: "Non-flow pages: which parts apply off-flow and the minimal page shape, with the homepage and BNS Lookup as the examples. Builder-facing content lives in the footer." },
          { kind: "added", text: "Numbers and live data became its own section. Identifiers are full where copied and short where referenced (gas swap). The read stamp names the chain the figure came from. The price the reader pays comes first, with exact post-condition semantics (BNS, BNS Lookup, gas swap). A faded approximate duration sits beside a block height (three apps), and each identifier row has a copy control." },
          { kind: "added", text: "Ligatures off in mono contexts (BNS and BNS Lookup), now in the shared app.css. Fixture mode is visible in chrome (three apps). The terminal step forks: Next steps on single-outcome flows, one action per branch on a verdict page. The glossary mapping is written once at the top of the constants module when end-user copy renames a term (gas swap)." },
          { kind: "added", text: "Step 0 of Building a new flow or page: open the running handoff file with zero-to-capture." },
          { kind: "candidate", text: "Eighteen single-app findings wait. They include the open rail state, Back over a blocked step, hidden role-impossible steps, the buy branch outside the rail and a second accent per mode. The list continues with the window bar preview, outcome first with evidence one click away, plain zeros, bound editable numbers and the copy inventory. Then kept submission records, two-currency ledgers, radio row lists, the header search form and blur-time validation. The remaining findings are screen rounding, unknown tokens never called spam, and the data table and stage list recipes." },
          { kind: "moved", text: "Storage keys, the URL contract and the persistence anchor went to static-first and the dApp skill. The em-dash rule went to writing-rules. Window derivation and tests went to the dApp skill. This skill keeps geometry and resume UI and points for the rest." },
          { kind: "reference", text: "Copy-by-path moved to references/scaffold.md. That file also gained the rail assertion verbatim and the handoff file as the last PRD acceptance criterion. The baseline check replaced the center-line check there. Stories went to references/incidents.md, font and layout facts to references/constants.md." },
          { kind: "dropped", text: "The superseded-until footnotes are resolved. components.md section 13 is now the corrected cycle bar. app.css carries the blocked state and the marker rules. tokens.css lost its em dashes, and the cross-promotion footer link is gone from components section 15." },
          { kind: "kept", text: "Foundations, the surface system and the voice section stayed whole and lost words." }
        ] }
    ]
  }
];

export const PROCESS = [
  { id: "capture", title: "zero-to-capture", since: "2026-10", file: "zt_skill-zero-to-capture.v1.md",
    text: "During any build, one dated handoff file in the app root records what surprised, broke or was corrected. Each entry is tagged with its target skill, its kind, where it stops applying and its provenance. A build never edits a skill." },
  { id: "merge", title: "zero-to-merge", since: "2026-10-19", file: "zt_skill-zero-to-merge.v1.md",
    text: "A merge session reads the current skills, the living ledger and every handoff newer than the last merge. It verifies app citations against source and assigns each rule a destination: core, candidate, reference, drop or moved. It proposes one skill at a time within an 1,800-word body budget. A candidate is promoted by a second app of a different shape and retired by two builds that do not need it." }
];

export const KINDS = {
  added: "Added",
  reworded: "Reworded",
  kept: "Kept",
  moved: "Moved to another owner",
  reference: "Moved to a reference file",
  candidate: "Demoted to candidate",
  dropped: "Dropped"
};
