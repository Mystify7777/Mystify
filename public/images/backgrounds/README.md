# Mode backgrounds

Add `gateway.webp`, `recruiter.webp`, `explorer.webp` and `engineer.webp` here.

- About 2560×1440, WebP, aim for under 300 KB each.
- Dark, with a quiet centre. No text, logos, UI, borders or widgets.
- After adding them, check desktop and phone crops, and adjust `--env-focus` in `src/app/globals.css`.

## Extra backgrounds

The right-click menu's "Change background" picks at random from the images listed for the current screen in `BACKGROUNDS` (`src/components/shell/context-menu-model.ts`). Keep each screen's default first. With a single image listed, the menu item stays disabled. Add a file here, then add its path to the list.
