# macOS

A menu bar item with the current season, and a desktop widget. macOS 14 or later.

```bash
brew install xcodegen
scripts/build.sh                                        # talks to localhost:3172
TINY_SEASONS_API=https://your-host scripts/build.sh     # talks to your deploy
```

Open `build/Build/Products/Release/Tiny Seasons.app`, then add the widget from the desktop's Edit Widgets. The build is signed for this Mac only; distributing it needs a Developer ID.

The Xcode project is generated from `project.yml`, so edit that rather than the project.
