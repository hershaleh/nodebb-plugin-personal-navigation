# nodebb-plugin-personal-navigation

Personal navigation customization for NodeBB 4.x and newer.

## Current status

This is the first UI prototype. When the forum header contains a Themes / עיצובים control, the plugin adds a **התפריט שלי** button immediately before it. The button opens a responsive, right-to-left Hebrew dialog.

The dialog is currently a placeholder. Personal menu editing, server-side storage per user account, and synchronization between devices are not implemented yet.

## Compatibility

- NodeBB: `>=4.0.0`
- Node.js: `>=20`

## Installation

Install the plugin from the NodeBB administration panel or from the plugin directory using npm:

```bash
npm install nodebb-plugin-personal-navigation
```

Then rebuild NodeBB assets and restart the forum:

```bash
./nodebb build
./nodebb restart
```

Activate **Personal Navigation** in the Admin Control Panel.

## Development

The plugin uses the standard NodeBB `plugin.json` configuration:

- `public/js/client.js` — header button and dialog
- `public/scss/main.scss` — responsive RTL styling
- `library.js` — server-side entry point

No NodeBB core files are modified.

## Notes

The header insertion currently looks for a visible control labelled Themes, Theme, or עיצובים. Themes and custom themes may use different markup or labels, so the insertion selector may need adjustment for a particular forum.

## License

MIT
