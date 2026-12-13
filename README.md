# nodebb-plugin-personal-navigation

Personal, per-account customization of the native NodeBB navigation menu.

## Features

- Adds **התפריט שלי** beside the Themes / עיצובים control when that control is present.
- Detects the forum's existing top-level navigation entries.
- Each logged-in user can hide or show native entries and reorder them.
- Users can add personal links directly to the same navigation menu.
- Preferences are stored server-side per NodeBB user ID and follow the user across devices.
- Hebrew, right-to-left, responsive settings dialog.
- No NodeBB core files are modified.

## Compatibility

- NodeBB: `>=4.0.0`
- Node.js: `>=20`

The frontend uses common NodeBB theme navigation structures. Themes that use a substantially different header/menu structure may need a small selector adjustment. The plugin must be tested with the active forum theme before production use.

## Installation

From the NodeBB installation directory:

```bash
npm install git+https://github.com/hershaleh/nodebb-plugin-personal-navigation.git
./nodebb build
./nodebb restart
```

Then activate **Personal Navigation** in the ACP.

## API

- `GET /api/v3/plugins/personal-navigation`
- `POST /api/v3/plugins/personal-navigation`

Both routes require an authenticated user. Settings are isolated by user ID.

## Development

- `library.js` — authenticated API routes and per-user persistence
- `public/js/client.js` — native menu detection, ordering, visibility and personal links
- `public/scss/main.scss` — RTL responsive settings dialog
- `plugin.json` — plugin registration

## License

MIT
