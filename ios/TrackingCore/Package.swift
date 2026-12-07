// swift-tools-version: 5.9
import PackageDescription
let package = Package(name: "RollSpotTracking", platforms: [.iOS(.v15), .macOS(.v12)], products: [.library(name: "RollSpotTracking", targets: ["RollSpotTracking"])], targets: [.target(name: "RollSpotTracking"), .testTarget(name: "RollSpotTrackingTests", dependencies: ["RollSpotTracking"])])
