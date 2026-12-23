// "Record Parked Car" App Intent, compiled into the main app target by
// plugins/withAutoPark.js. A user's Shortcuts automation ("when my car's
// Bluetooth disconnects -> Get Current Location -> Record Parked Car") runs it
// in the background, possibly with the phone locked. It only stores the spot
// and posts a local notification; JS picks the spot up later through React
// Native's `Settings` module (UserDefaults.standard).

import AppIntents
import CoreLocation
import Foundation
import UserNotifications

private let carsKey = "sweepalert.cars"
private let pendingSpotsKey = "sweepalert.pendingSpots"

@available(iOS 16.0, *)
struct SweepCar: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Car"
    static var defaultQuery = SweepCarQuery()

    let id: String
    let name: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)")
    }
}

@available(iOS 16.0, *)
struct SweepCarQuery: EntityQuery {
    func entities(for identifiers: [SweepCar.ID]) async throws -> [SweepCar] {
        storedCars().filter { identifiers.contains($0.id) }
    }

    func suggestedEntities() async throws -> [SweepCar] {
        storedCars()
    }

    /// Cars as written by JS: an array of `{id, name}` dictionaries.
    private func storedCars() -> [SweepCar] {
        let raw = UserDefaults.standard.array(forKey: carsKey) ?? []
        return raw.compactMap { item in
            guard let car = item as? [String: Any],
                  let id = car["id"] as? String,
                  let name = car["name"] as? String
            else { return nil }
            return SweepCar(id: id, name: name)
        }
    }
}

@available(iOS 16.0, *)
enum CarParkedError: Error, CustomLocalizedStringResourceConvertible {
    case noLocation

    var localizedStringResource: LocalizedStringResource {
        switch self {
        case .noLocation:
            return "No location was provided. Add \"Get Current Location\" before this action and pass its result in."
        }
    }
}

@available(iOS 16.0, *)
struct CarParkedIntent: AppIntent {
    static var title: LocalizedStringResource = "Record Parked Car"
    static var description = IntentDescription("Saves where you parked a car so you can confirm the spot in SweepAlert.")
    static var openAppWhenRun: Bool = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed

    @Parameter(title: "Car")
    var car: SweepCar

    @Parameter(title: "Location")
    var location: CLPlacemark

    static var parameterSummary: some ParameterSummary {
        Summary("Record \(\.$car) parked at \(\.$location)")
    }

    // Main actor so two automations can't interleave the read-merge-write.
    @MainActor
    func perform() async throws -> some IntentResult {
        guard let fix = location.location else { throw CarParkedError.noLocation }

        var spot: [String: Any] = [
            "lat": fix.coordinate.latitude,
            "lng": fix.coordinate.longitude,
            "at": (Date().timeIntervalSince1970 * 1000).rounded(),
        ]
        if fix.horizontalAccuracy > 0 {
            spot["accuracy"] = fix.horizontalAccuracy
        }

        let defaults = UserDefaults.standard
        var pending = defaults.dictionary(forKey: pendingSpotsKey) ?? [:]
        pending[car.id] = spot
        defaults.set(pending, forKey: pendingSpotsKey)

        await notify()
        return .result()
    }

    /// Best effort: the spot is already stored, so a failure here is ignored.
    /// Never asks for permission; that is the app's job.
    private func notify() async {
        let content = UNMutableNotificationContent()
        content.title = "\(car.name) parked?"
        content.body = "Tap to check the street and save this parking spot."
        content.sound = .default
        // Same identifier per car, so a repeat replaces the earlier one.
        let request = UNNotificationRequest(
            identifier: "sweepalert.parked.\(car.id)", content: content, trigger: nil)
        try? await UNUserNotificationCenter.current().add(request)
    }
}
