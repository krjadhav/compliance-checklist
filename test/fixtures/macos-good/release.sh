#!/bin/sh
set -eu
codesign --force --options runtime --timestamp --sign "Developer ID Application" Receipts.app
ditto -c -k --keepParent Receipts.app Receipts.zip
xcrun notarytool submit Receipts.zip --keychain-profile notary --wait
xcrun stapler staple Receipts.app
xcrun stapler validate Receipts.app
