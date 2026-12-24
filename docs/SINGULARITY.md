# Singularity 1.0
No space for cheaters.

Local review build for Applees-TZG-Web-Edition, release 324. No release number changes. No production actions.

## Scope

- The loader checks the game module version and manifest entry, then validates the authenticated account snapshot before hydration. Guest loading skips account validation. No device scan, separate telemetry polling or additional authentication request.
- World movement uses the existing achievement observer. The database logs rejected manual movement and preserves the existing errors and recovery behavior. The multiplayer relay and WebRTC receivers also validate incoming movement. A movement outlier is dropped without a strike because packet timing alone cannot confirm intent. The relay only sees fallback traffic. Peer movement is not fully server authoritative.
- The save guard checks identity, revision, shape, removed inventory at achievement catalog prices and a 100 RC per minute exploration allowance (20 discoveries at 5 RC each). This is a heuristic. Offline batches, combined mining and sale before sync, and developer grants may need reconciliation. In particular, inventory origins and discoveries are not fully proven. Review these cases in staging before enabling enforcement.
- The five language text rules cover selected abuse phrases, spacing, Unicode normalization, common lookalikes and repeated messages. They are a baseline with possible misses and false positives. No media or voice moderation. Existing send limits remain active. A rolling repeat check uses a message fingerprint. Warning history stores subject, mutation, reason, count and time. Establish appropriate retention before release.
- Authenticated warnings are serialized by account. Strike three resets the active count and blocks that session on require_player paths. The UI requests local sign-out and reloads after acknowledgement. Other active sessions and already open connections are not globally revoked. Guest warnings follow the existing visitor ID and reload the guest UI. A guest does not have an authenticated session to revoke.
- The migration wraps existing functions and expects the five current chat signatures. Recheck wrappers after future RPC changes. Test against a disposable copy of the full schema before release. No migration has been applied to a hosted database.

## Local checks

Use Node 22.13+ and the repository test dependencies. Run from the project root.

```sh
node tests/cloud-save.mjs
node tests/multiplayer.mjs
node tests/singularity.mjs
node tests/singularity-ui.mjs
```

The SQL test uses an isolated PGlite database with fixture RPCs. The Chromium test renders the entry markup with available local styles, replaces normal startup with controlled test state and covers five screen sizes and five locales. Set CHROMIUM_PATH to use an installed Chromium. These tests do not exercise hosted authentication, a full release build, or live multiplayer.
