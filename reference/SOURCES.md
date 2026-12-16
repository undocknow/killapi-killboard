# Reference source snapshots

The frontend is ported from source, not only from built assets.

- **EVE-KILL/Shrike**: https://github.com/EVE-KILL/Shrike
  - Revision: `b7a7a13815b04d70c009d3005a893c15c753cc4a`
  - Source: `reference/ui/frontend/` (`.templ`, Go view helpers, static CSS/JS).
  - Imported styles: `src/reference/site.css` and `src/reference/kill-detail.css`.
- **zKillboard**: https://github.com/zKillboard/zKillboard
  - Revision: `7af57eaf88ca3045a11e225b814667bf2421353a`
  - Source: `reference/zkillboard/templates/`, `reference/zkillboard/css/`, `reference/zkillboard/js/`.

Backend-specific handlers, authentication, comments, advertising, account settings, and server-rendered route code are trimmed or replaced with frontend-only React and killapi API calls.
