# nodebb-plugin-personal-navigation

Personal navigation shortcuts for NodeBB 4.x and newer.

## Features

- Adds **התפריט שלי** before the Themes / עיצובים control when it is present in the forum header.
- Hebrew, right-to-left, responsive management dialog.
- Add links already present in forum navigation or add custom links.
- Reorder, hide/show, and remove entries.
- Saves each user's list server-side in a plugin-owned database key, isolated by NodeBB user ID and synchronized across devices.
- Authenticated API routes; guests cannot read or modify a user's list.
- No NodeBB core files are modified.

## Compatibility

- NodeBB: `>=4.0.0`
- Node.js: `>=20`

## Installation

The repository is not assumed to be published on npm. From the NodeBB installation directory, install directly from GitHub:

```bash
npm install git+https://github.com/hershaleh/nodebb-plugin-personal-navigation.git
./nodebb build
./nodebb restart
```

Then activate **Personal Navigation** in the ACP.

## API

- `GET /api/v3/plugins/personal-navigation`
- `POST /api/v3/plugins/personal-navigation`

Both routes require an authenticated user. The server validates the item count, IDs, labels, URL schemes, and field lengths.

## Development

- `library.js` — API routes and per-user persistence
- `public/js/client.js` — menu button and editor
- `public/scss/main.scss` — RTL responsive styling
- `plugin.json` — NodeBB plugin and hook registration

## Current scope

The dialog manages a personal shortcut list. It does not yet rewrite NodeBB's native global navigation or rearrange the original menu items for the entire forum.

## License

MIT
