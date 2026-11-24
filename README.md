# project

TODO: what this project is.

## Using this template
1. On GitHub: **Use this template → Create a new repository** (keep it private).
2. In the new repo's **Settings → General → Pull Requests**, check
   **Automatically delete head branches** (not copied from the template).
3. Update this README, the `<title>` and meta description in
   `public/index.html`, and `connect-src` in `netlify.toml` if the site
   calls external APIs.
4. GitHub → **Settings → Applications → Netlify → Configure**: add the new
   repo, so Netlify can see it.
5. Netlify: **Add new site → Import from Git**, pick the repo, branch `main`,
   leave the build command empty (`netlify.toml` sets the publish directory).
   The project starts Private; use **Make public** when ready.

## Files
- `CLAUDE.md`: standing instructions for Claude Code sessions.
- `public/`: the site. Only this folder is deployed.
- `netlify.toml`: Netlify config and security headers.
- `package.json`: `npm test` script (no dependencies).
- `test/`: tests, run with Node's built-in test runner. The starter test
  checks the HTML has no inline scripts or styles, which the CSP would block.

## Run locally
```bash
python3 -m http.server 8000 --directory public
```

## Test
```bash
npm test
```
