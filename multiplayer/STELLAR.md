# Stellar heat and ship durability

Run `node multiplayer/build-stars.mjs` before bundling the Worker. The web build also runs this step. Run `npm run test:stellar` to verify the generated catalog and the gameplay rules.

Use `multiplayer/entry.mjs` as the Worker module entry point with the existing SQLite-backed `LOBBY` Durable Object binding, origin allowlist and Supabase configuration. The Worker creates its own ship_state table. No Supabase schema changes are needed. Release the Worker before the web client. The updated client requires a flight connection for both modes.

## Catalog

The build includes the normal catalog and the temporal system. Planet types and giants participate. Explicit hostStar or parent metadata takes precedence over the nearest star in the same system. Moons and dwarf planets are excluded. The stellar surface uses the same collision radius as the game.

For planetless stars set luminosity in solar units. When absent, the build estimates it from the squared radius ratio to the Sun, assuming equal surface temperature. STELLAR_RADIUS_SCALE defaults to 520000 world units at one solar luminosity. The fallback uses the square root of luminosity with a minimum of 1.1 surface radii.

## Runtime

The existing multiplayer room receives movement samples. Solo sessions use /solo on the same Worker with one isolated object per Supabase identity or guest session. Guests receive a random session identifier kept in session storage. Durability belongs to the ship in that mode. The server owns the damage schedule, health, destruction ID, Earth recovery and deadline. Critical durability begins at 20%. Damage alerts occur once per exposure, with a separate critical warning.

The browser predicts physics and supplies movement samples. The Worker checks finite coordinates, orientations, elapsed distance, system transitions and swept intersections. It uses server time and the last accepted position between updates. A first pose can come from the existing local flight save. The Worker does not replay flight controls or independently verify the original save. The stored viewpoint list covers bookmarks observed during this room session. Local warp samples follow a bounded path to the destination. Cross-system travel never sweeps between unrelated coordinate systems. Network delay can affect the observed crossing time.

Normal notices use the notification cue. Warnings use notificationWarning. Neither notification path changes speed, black holes or ship effects.
