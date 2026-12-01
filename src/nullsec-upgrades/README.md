# Nullsec Upgrades 1.2.4

Target: EveJS 261130.2; Launcher 1.0.97 (native and Docker). Import using the Launcher, configure, and restart the server. Stop the server before updating. Back up and preserve `config/nullsec-upgrades.json` and `config/nullsec-upgrades-state.json`. Do not run two versions at once. The stable GitHub update source is preserved.

## Features

- Mining escalations: configurable Array 1/2/3 chances (5/15/25% defaults), chain rolls, a persistent count-only queue, up to two automatic active escalations per system, 24-hour lifetime, scenery and notifications.
- Ore scaling: optional per-array quantity bonuses (10/20/30% defaults).
- Tier distribution: configurable grade IV/III/II/I volume targets (50/30/15/5 defaults), optional Array-specific distribution and randomness. Whole-rock assignment can deviate from targets.
- Standard site replacement: instant option or configurable 60/260/600-minute cooldowns; persistent deadlines and cycling protection. Completed managed beacons are hidden while native cleanup protects occupied grids. Replacement needs a distinct clear slot.
- Mercoxit: native eligibility, templates and spawning remain authoritative. Configure timer (12 hours) and maximum queued reserves (3) for guaranteed Array 3 Enormous deposits. Zero hours means immediate replacement; zero reserves means no stockpile. Native chance deposits and Array 2 deposits are unaffected.
- Industrial and Military index multipliers: independently scale native gains (default 1.00); native decay and settlement remain unchanged. The native global gain multiplier also applies.
- Force Strategic Index 5: one startup operation for existing player-owned nullsec claims. Updates native claim age; disabling does not undo the change.
- Index Points: optional live sum of native levels (0–15). Optional cached startup bonuses of +1 percentage point escalation chance and +1% natural local power/workforce per point. No bonus on imports. External API: `globalThis.__nullsecUpgrades.getIndexPoints(systemID)`.
- Automatic planetary resources: optional virtual natural power/workforce without skyhooks.
- Startup mining site reset and staff-only `/miningescalation`, `/nukeminingsites local`, `/nukeminingsites all`, `/nukeminingsites escalation`. Back up saves before destructive commands.
- Verbose Logging (default OFF, last Launcher option): ordinary troubleshooting logs and staff index debug menu only. No embedded validation engine.

## Mod Validator discovery contract

The internal ID remains `nullsec-upgrades` and the display name remains `Nullsec Upgrades`. `mod-identity.json` contains `author: "JcKalck"`, version, ID, display name and validator API version. It is not a user setting. The Launcher manifest has no new schema fields.

Optional server integration: `globalThis.__nullsecUpgrades.validator.metadata` (frozen) and `globalThis.__nullsecUpgrades.validator.snapshot(systemID)` (detached copy). Available regardless of Verbose Logging after supported loader initialization. The snapshot returns configuration, existing hook flags, cached durable journal (null until initialized), state availability, owner role and optional per-system Index Points data (null until available). It does not load the journal, alter gameplay, run tests or schedule work. Mod Validator must discover this interface and own all validation logic, observation and reports. API v2 adds `validator.subscribe(listener)`, returning an unsubscribe function. Each callback receives detached `{type, atMs, data}` evidence; subscribe before gameplay/startup events to observe them. No replay, polling, validation, or history. Callbacks must be fast and read-only; exceptions and rejected promises are isolated. The adapter must be updated separately. Server dispatch does not establish client rendering. Ore row events can repeat during native layout reconstruction and should be deduplicated by the validator. Do not treat hook flags as proof of feature correctness.

## Compatibility and limitations

Essential native version checks, guarded transformations, error handling, and save consistency safeguards remain. Native index settlement may lag up to 60 seconds. A crash between queue reservation and site creation can lose a queued escalation. Live native/Docker integration, occupied-grid teardown, Mercoxit migration and client-side behavior still require testing. Build-time regression checks are run outside the distributed gameplay package. No GitHub publication is performed by this build.

### Passive evidence (API v2)

```js
const api = globalThis.__nullsecUpgrades?.validator;
const unsubscribe = api?.subscribe(({ type, atMs, data }) => {
  // Mod Validator owns recording, correlation, assertions and reports.
});
// unsubscribe?.();
```

Event types (when the corresponding gameplay path executes):

- `escalation.roll`: parent/system/tier, base and effective chances, bonus, roll, fresh/recovered status, fresh outcome, queue before/after. Recovery does not constitute another roll.
- `escalation.created`, `escalation.queueConsumed`, `escalation.queueRestored`: spawned identity, expiry, authored scenery, recipients, queue outcome and failure restoration. Native queue is count-only; queued child creation cannot be attributed to an individual parent roll.
- `ore.tierPlan`, `ore.row`: target and planned grade shares, original/final type and quantity per native row, actual apportioned count and unit volume. Row events are generation evidence, not a unique inventory transaction; native reconstruction can repeat them. Plan events occur when a new plan is calculated. Quantity hooks run when ore scaling or tier mixing is active.
- `notification.dispatch`: attempted native notification dispatch and fallback dispatch status. This is not a client acknowledgement.
- `site.lifecycle`, `respawn.deadline`, `respawn.created`, `beacon.removal`: managed lifecycle transitions, cooldowns and native occupied-grid removal result. Tracker invocation is not proof of client receipt. 
- `mercoxit.plan`, `mercoxit.consumed`, `mercoxit.depleted`: reserve timing, counts and native site identity.
- `index.gain`, `index.settled`, `index.decay`, `index.snapshot`, `strategic.updated`: native inputs, acceptance, settlement and decay results, startup snapshot and actual changed claim state.
- `resources.natural`, `resources.local`, `resources.bonus`, `resources.final`: natural inputs on cache creation, native and virtual local values, cached index bonus, transfer delta, imports, exports, available and allocated resources. Resource hooks are installed when either resource feature is enabled.
- `command.result`, `command.nukeCompleted`, `reset.completed`: command reply, completion of the asynchronous all-system reset, startup reset switch result.

Evidence is live-only: no retained history, no automatic replay and no subscriber discovery loop. Subscribe before startup work for startup evidence. Mod Validator must deduplicate repeated calculations, and use its own client observation for actual visuals or notification visibility. The publisher invokes listeners synchronously, so slow subscribers can add latency; do not perform blocking work in a callback. Subscriber exceptions and rejected promises are swallowed without logging. No new persistent fields or configuration options.
