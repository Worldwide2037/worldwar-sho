# NEX for iOS

This is the iOS companion app for NEX. It uses Apple's WKWebView to display the existing hosted NEX web app:

https://worldwide2037.github.io/worldwar-sho/

The website files are not copied into or modified by this iOS project. Website updates remain shared by the web, Android, and iOS wrappers.

## Generate the Xcode project

Requires macOS, Xcode, and XcodeGen:

```sh
brew install xcodegen
cd ios
xcodegen generate
```

Then open `NEX.xcodeproj` in Xcode and run the NEX scheme on an iPhone simulator or connected iPhone.

## GitHub Actions

The iOS workflow validates a simulator build and creates an unsigned iOS device archive. These artifacts are for build validation only; the unsigned archive is not installable on a physical iPhone.

A distributable IPA for TestFlight or the App Store requires Apple signing assets (an Apple Developer account, distribution certificate, and provisioning profile) configured securely in GitHub Actions. Never commit certificates, private keys, provisioning profiles, or passwords to this repository.

## App icon

The final NEX iOS app icon should be added as an Xcode asset catalog before release.
