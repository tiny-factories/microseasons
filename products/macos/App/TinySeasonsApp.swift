import SwiftUI

@MainActor
final class SeasonModel: ObservableObject {
    @Published private(set) var glance: Glance?
    @Published private(set) var problem: String?
    @Published private(set) var place = UserDefaults.standard.string(forKey: "place") ?? "Tokyo"

    init() {
        Task { [weak self] in
            while let self {
                await self.refresh()
                // A first-time almanac takes a minute or two to write.
                let wait: Duration = self.glance?.almanacStatus == "generating" ? .seconds(45) : .seconds(1800)
                try? await Task.sleep(for: wait)
            }
        }
    }

    func refresh() async { await load(place) }

    /// Keeps the previous place when the new one can't be loaded.
    func choose(_ name: String) async {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        if !trimmed.isEmpty { await load(trimmed) }
    }

    private func load(_ name: String) async {
        do {
            glance = try await SeasonAPI.fetch(place: name)
            problem = nil
            place = name
            UserDefaults.standard.set(name, forKey: "place")
        } catch {
            problem = error.localizedDescription
        }
    }
}

@main
struct TinySeasonsApp: App {
    @StateObject private var model = SeasonModel()

    var body: some Scene {
        MenuBarExtra {
            MenuPanel(model: model)
        } label: {
            // Just the kanji: a sentence would crowd the menu bar.
            Text(model.glance?.kanji ?? "候")
                .accessibilityLabel(model.glance?.name ?? "Tiny Seasons")
        }
        .menuBarExtraStyle(.window)
    }
}

struct MenuPanel: View {
    @ObservedObject var model: SeasonModel
    @State private var draft = ""
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let swatch = (model.glance ?? .sample).swatch(scheme)
        VStack(alignment: .leading, spacing: 14) {
            if let glance = model.glance {
                SeasonView(glance: glance).frame(height: 210)
            }
            if let problem = model.problem { Text(problem).font(.callout) }
            HStack {
                TextField("City", text: $draft)
                    .textFieldStyle(.plain)
                    .onSubmit { Task { await model.choose(draft) } }
                Button("Quit") { NSApplication.shared.terminate(nil) }
                    .buttonStyle(.plain)
                    .foregroundStyle(Color(hex: swatch.accent))
            }
        }
        .padding(18)
        .frame(width: 340)
        .foregroundStyle(Color(hex: swatch.ink))
        .background(Color(hex: swatch.bg))
        .onAppear { draft = model.place }
        .task { await model.refresh() }
    }
}
