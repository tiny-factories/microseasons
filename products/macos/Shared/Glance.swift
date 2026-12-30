import SwiftUI

/// The payload of `GET /api/v1/widget`.
struct Glance: Codable, Equatable {
    struct Swatch: Codable, Equatable { let bg, ink, accent: String }
    struct Palette: Codable, Equatable { let light, dark: Swatch }

    let date, place, name, notice: String
    let isLocal: Bool
    let almanacStatus: String
    let startDate, endDate: String
    let palette: Palette
    let koId, koTotal: Int
    let kanji: String
    let condition: String?
    let tempC: Double?

    static let sample = Glance(
        date: "2026-12-24", place: "Portland, United States",
        name: "Licorice ferns green the wet cliffs",
        notice: "Around now: winter ferns unfurl, deep dark afternoons.",
        isLocal: true, almanacStatus: "ready", startDate: "2026-12-22", endDate: "2026-12-26",
        palette: Palette(
            light: Swatch(bg: "#c7deed", ink: "#482231", accent: "#2a4a86"),
            dark: Swatch(bg: "#482231", ink: "#c7deed", accent: "#ffd0dc")),
        koId: 64, koTotal: 72, kanji: "乃東生", condition: "Overcast", tempC: 6.8)

    var weather: String? {
        guard let tempC else { return nil }
        let temperature = Measurement(value: tempC, unit: UnitTemperature.celsius)
            .formatted(.measurement(width: .abbreviated, usage: .weather, numberFormatStyle: .number.precision(.fractionLength(0))))
        return [condition, temperature].compactMap { $0 }.joined(separator: ", ")
    }

    var dates: String {
        let parse = Date.ISO8601FormatStyle(timeZone: .gmt).year().month().day()
        guard let start = try? parse.parse(startDate), let end = try? parse.parse(endDate) else { return "" }
        let formatter = DateIntervalFormatter()
        formatter.dateTemplate = "MMMd"
        formatter.timeZone = .gmt
        return formatter.string(from: start, to: end)
    }

    func swatch(_ scheme: ColorScheme) -> Swatch { scheme == .dark ? palette.dark : palette.light }
}

enum SeasonAPI {
    enum Failure: LocalizedError {
        case placeNotFound, unavailable
        var errorDescription: String? {
            switch self {
            case .placeNotFound: "We couldn't find that place. Try a nearby city."
            case .unavailable: "Couldn't reach Tiny Seasons. It will try again soon."
            }
        }
    }

    static func url(place: String, on date: Date = .now, base: String) -> URL? {
        let day = Date.ISO8601FormatStyle(timeZone: .current).year().month().day().format(date)
        var parts = URLComponents(string: base + "/api/v1/widget")
        parts?.queryItems = [.init(name: "place", value: place), .init(name: "date", value: day)]
        return parts?.url
    }

    static func fetch(place: String) async throws -> Glance {
        let base = Bundle.main.object(forInfoDictionaryKey: "TinySeasonsAPI") as? String ?? ""
        guard let url = url(place: place, base: base) else { throw Failure.unavailable }
        do {
            let (data, response) = try await URLSession.shared.data(for: URLRequest(url: url, timeoutInterval: 15))
            let status = (response as? HTTPURLResponse)?.statusCode
            if status == 404 { throw Failure.placeNotFound }
            guard status == 200 else { throw Failure.unavailable }
            return try JSONDecoder().decode(Glance.self, from: data)
        } catch let failure as Failure {
            throw failure
        } catch {
            throw Failure.unavailable
        }
    }
}

extension Color {
    init(hex: String) {
        let value = Int(hex.dropFirst(), radix: 16) ?? 0
        self.init(
            red: Double(value >> 16 & 0xff) / 255,
            green: Double(value >> 8 & 0xff) / 255,
            blue: Double(value & 0xff) / 255)
    }
}
