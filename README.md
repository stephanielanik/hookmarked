# Hookmarked

**Right where you left off.**

Hookmarked is a crochet journal for keeping project checkpoints, row counters, patterns, stitches, and materials together. New installations start with an empty project list and the US stitch library. Load the optional sample projects from the empty My Projects view. Delete individual sample projects from their overview.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Open the `/hookmarked/` base path shown by Vite. The production build includes the offline service worker. After the first online load and precache, the journal and saved PDFs work offline. Links to original pattern websites and tutorial websites require connectivity.

Run the browser regression tests against the production build with `npx playwright install chromium` and `npm run test:browser`. If Chromium is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its path.

## Device storage and backups

Data belongs to the browser profile and site origin where it was entered. There is no server-side account or automatic device synchronization. Browser settings, private browsing, low device storage, and clearing site data can affect persistence. The Cloud preview, GitHub Pages, and a local Vite process each have separate storage.

On iPhone and iPad, choose a PDF through **Import PDF from Files**. When iCloud Drive is available in Files, it can be used as the source. Hookmarked copies the file into IndexedDB. The copy can be viewed offline without editing the source file. Add the production app to the Home Screen from Safari to use it as a PWA. Keep a ZIP backup before changing browser or installation contexts.

Open **Backup & storage** to export records, uploaded PDFs, and photos as a ZIP. Restore validates the manifest, media sizes, and SHA-256 checksums before writing. It merges by stable record ID and reports imported records, duplicates, and conflicting records. A conflict preserves the existing local record. A conflicting binary ID aborts the restore. Browser storage usage is estimated when the browser exposes quota information.

## Architecture

React and TypeScript render the journal and handle navigation through URL fragments, so project and pattern links resolve on a static host. The `Repository` interface supplies collection operations, binary reads, atomic counter updates, and backup snapshots. UI code works through that interface. Stable identifiers and the repository boundary provide a place to add future synchronization.

Projects contain a whole-project checkpoint and counters plus optional component workspaces. Patterns, stitch entries, and inventory are independent collections and link to projects by ID. Stored files live in a separate IndexedDB object store. Record and binary writes share a transaction. The database version is independent of the ZIP version. Add IndexedDB schema steps to `openRepository` and update the migration test when changing record structure. Preserve compatibility with exported backup versions in the backup reader.

The PDF reader uses the bundled PDF.js worker and local font and decoding assets. The service worker precaches the production shell and bundled reading assets. Browser-stored project data remains in IndexedDB when the app shell is updated.

## GitHub Pages

The static build uses `/hookmarked/` for assets, manifest scope, and service worker navigation. The Pages workflow runs only when dispatched manually. After review, enable GitHub Actions as the Pages source and dispatch **Publish to GitHub Pages** from the reviewed branch.
