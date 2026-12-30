#!/bin/sh
# Generate the Xcode project and build an ad-hoc signed app. Needs `brew install xcodegen`.
set -eu
cd "$(dirname "$0")/.."
xcodegen generate --quiet
xcodebuild -quiet -project TinySeasons.xcodeproj -scheme TinySeasons -configuration Release \
  -derivedDataPath build ${TINY_SEASONS_API:+TINY_SEASONS_API="$TINY_SEASONS_API"} build
echo "Built build/Build/Products/Release/Tiny Seasons.app"
