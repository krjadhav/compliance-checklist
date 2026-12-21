#!/bin/sh
codesign --force --sign - Broken.app
xcrun altool --notarize-app --file Broken.zip
