# nodebb-plugin-personal-navigation

Personal, per-account customization of the native NodeBB navigation menu.

## Features

- Adds **התפריט שלי** beside the Themes / עיצובים control when present.
- Detects the navigation entries beside that control in the active theme.
- Each logged-in user can hide/show native entries and reorder them.
- Users can add personal links directly into the same navigation menu.
- Preferences are stored server-side per NodeBB user ID and follow the user across devices.
- Hebrew, right-to-left, responsive settings dialog.
- No NodeBB core files are modified.

## Compatibility

- NodeBB: `>=4.0.0`
- Node.js: `>=20`

Menu detection is based on the active theme's navigation structure. Verify it on a staging forum before production use; themes with a different structure may need selector adjustments.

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
