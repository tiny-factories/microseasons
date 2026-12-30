#!/bin/sh
# Wrap dist/safari in an Xcode project at dist/safari-app and build it unsigned-for-distribution.
set -eu
APP="Tiny Seasons for Safari"
cd "$(dirname "$0")/.."
node scripts/build.mjs
rm -rf dist/safari-app
xcrun safari-web-extension-converter dist/safari --project-location dist/safari-app \
  --app-name "$APP" --bundle-identifier "space.tinyfactories.Tiny-Seasons-for-Safari" \
  --swift --macos-only --copy-resources --no-open --no-prompt
xcodebuild -quiet -project "dist/safari-app/$APP/$APP.xcodeproj" \
  -scheme "$APP" -configuration Debug -derivedDataPath dist/safari-app/build \
  CODE_SIGN_IDENTITY=- build
echo "Built dist/safari-app/build/Build/Products/Debug/$APP.app"
