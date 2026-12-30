import AppIntents
import SwiftUI
import WidgetKit

struct PlaceIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Place"
    static var description = IntentDescription("Choose whose seasons to show.")

    @Parameter(title: "City", default: "Tokyo")
    var city: String
}

struct SeasonEntry: TimelineEntry {
    let date: Date
    let glance: Glance?
}

struct SeasonProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> SeasonEntry { SeasonEntry(date: .now, glance: .sample) }

    func snapshot(for intent: PlaceIntent, in context: Context) async -> SeasonEntry {
        if context.isPreview { return placeholder(in: context) }
        return SeasonEntry(date: .now, glance: try? await SeasonAPI.fetch(place: intent.city))
    }

    func timeline(for intent: PlaceIntent, in context: Context) async -> Timeline<SeasonEntry> {
        let glance = try? await SeasonAPI.fetch(place: intent.city)
        // Hourly keeps weather honest; retry sooner when there is something to wait for.
        let soon = glance == nil || glance?.almanacStatus == "generating"
        let hourly = Date.now.addingTimeInterval(soon ? 300 : 3600)
        let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86_400))
        return Timeline(entries: [SeasonEntry(date: .now, glance: glance)], policy: .after(min(hourly, midnight)))
    }
}

struct SeasonWidgetView: View {
    let entry: SeasonEntry
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        Group {
            if let glance = entry.glance {
                SeasonView(
                    glance: glance,
                    titleSize: family == .systemSmall ? 18 : family == .systemMedium ? 24 : 38,
                    showsNotice: family != .systemSmall,
                    showsRuler: family != .systemSmall)
            } else {
                Text("Couldn't reach Tiny Seasons. It will try again soon.").font(.callout)
            }
        }
        .containerBackground(Color(hex: (entry.glance ?? .sample).swatch(scheme).bg), for: .widget)
    }
}

@main
struct SeasonWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "SeasonWidget", intent: PlaceIntent.self, provider: SeasonProvider()) {
            SeasonWidgetView(entry: $0)
        }
        .configurationDisplayName("Season")
        .description("The small season happening around you right now.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
