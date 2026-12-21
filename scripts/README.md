# Draw the profile

From the root of this repository, run `node scripts/render.mjs` to redraw the four SVGs and the part of the README between the snapshot comments. Run `node scripts/render.mjs --check` to detect a mismatch. Both commands work offline with Node 22 or later.

## Refresh a snapshot

With GitHub CLI signed in, run `node scripts/collect.mjs`, then redraw. The default cutoff is yesterday in UTC. Pass a complete date such as `2026-12-20` to set the end of the commit series. This makes one GraphQL request for five named public projects. Stop if a project becomes private, moves, is archived or returns incomplete language data.

The nine calendar buckets count every author and include merges on the default branch. The last month can be partial. Language totals use GitHub’s detected bytes at collection time. The snapshot records the branch tips at that time. A past cutoff does not rewind the language totals or restore a rewritten branch.

## Review

Check the dates and branch links, compare the table to the snapshot, then open both sizes of each chart. Keep the Golden’s outline on the night sky, leave room above each value and check that every language fits. Change the palette or illustration in `render.mjs`. The wide and phone versions share the same numbers. Open a pull request for the reviewed changes. No running service, personal token in the repo or scheduled commits are needed.

## Monthly update

The [chart workflow](../.github/workflows/charts.yml) uses a standard public GitHub runner. On the first of each month it counts through the last complete UTC month and writes only the snapshot, the four images and the README. If the branch moves, the push stops. The workflow checks pull requests offline with read access. Run the workflow by hand on main to test a refresh without publishing anything.
