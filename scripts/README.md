# Public project data

The profile embeds two SVGs from [the public data service](https://palm-project-graphs.palmzamak2547.workers.dev/). Each image carries its own UTC timestamp. The service checks the five public default branches, reuses a combined result for up to 30 seconds per edge location and asks GitHub to revalidate the image. [GitHub's image proxy](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-anonymized-urls) can keep an older copy. The separate data page checks every minute while visible.

## Counting

- The chart covers nine calendar months in UTC. GitHub counts commits reachable from each default branch, including merges and all authors. These totals differ from personal contributions.
- The [saved snapshot](../data/) supplies completed months. For open or missing periods, the service reads the public branch tip and checks the last page of the one-commit GitHub history query. A branch change selects a new cache key. Rewritten history in a closed month follows the next archive.
- The language figure reports the largest language in each repository as a share of GitHub's detected bytes. Linguist can take time to refresh after a push.
- A missing or partial result shows the last complete snapshot with its date. The service has a fixed allowlist. It receives no GitHub credential or webhook and forwards no visitor cookies or query strings.

## Verify and maintain

Use Node 22.12 or later. Run `node --test scripts/live.test.mjs` and `node scripts/render.mjs --check` offline. The checks cover a new commit, pagination, source failure and unsupported requests.

The [workflow](../.github/workflows/charts.yml) updates the archive on the first UTC day of each month. A manual run rehearses collection with no push. To reproduce locally, authenticate GitHub CLI and run `node scripts/collect.mjs YYYY-MM-DD` with a completed UTC day, then `node scripts/render.mjs`. Review the data, monthly table, branch links and four SVGs. Historical cutoffs affect counts only.

Edit `charts.mjs` for the visuals and `live.mjs` for the HTTP handler. The Worker runs these two modules with a bundled copy of `data/activity.json` as an offline fallback. Release from the owner account after testing. Keep the existing hostname and do not bind a production application domain. Test the live JSON and both SVG sizes through GitHub. To revert the live feed, use the relative SVG filenames from the archive.
