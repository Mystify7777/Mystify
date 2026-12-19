# Mode backgrounds

Right-click or long-press an empty area and choose **Change background**. Each screen randomly picks a different image from its own list. Choices survive a reload in the same tab.

| Default          | Alternatives                          |
| ---------------- | ------------------------------------- |
| `gateway.webp`   | Threshold at Dusk, Storm on the Glass |
| `recruiter.webp` | Dawn Terrace, Orrery Hall             |
| `explorer.webp`  | Aurora Overlook, Nebula Vista         |
| `engineer.webp`  | Machine Hall, Signal Ridge            |

## Adding a background

Save the WebP here and add its URL to the screen's list in `BACKGROUNDS` (`src/components/shell/context-menu-model.ts`). Keep the CSS default first. With a single image listed, the menu item stays disabled.

- Use 2560×1440 WebP under 300 KB, named `<screen>-<nn>-<slug>.webp`.
- Dark, with a quiet centre. No text, logos, UI, borders or widgets.
- Check the desktop and phone crops. At 390×844 only the middle 26% of the image is visible.
