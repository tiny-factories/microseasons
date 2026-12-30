import SwiftUI

/// The year as 72 ticks, with the current season standing tall.
struct YearRuler: View {
    let current, total: Int
    let ink, accent: Color

    var body: some View {
        Canvas { context, size in
            let step = (size.width - 3) / CGFloat(total - 1)
            for i in 0..<total {
                let isNow = i + 1 == current
                let height = isNow ? size.height : size.height * (i % 6 == 0 ? 0.45 : 0.25)
                let rect = CGRect(x: CGFloat(i) * step, y: size.height - height, width: isNow ? 3 : 1, height: height)
                context.fill(Path(rect), with: .color(isNow ? accent : ink))
            }
        }
        .accessibilityHidden(true)
    }
}

/// Season name, kanji, year ruler, dates and weather. Shared by the menu and the widgets.
struct SeasonView: View {
    let glance: Glance
    var titleSize: CGFloat = 26
    var showsNotice = true
    var showsRuler = true
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let swatch = glance.swatch(scheme)
        let accent = Color(hex: swatch.accent)
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 8) {
                    Text(glance.name)
                        .font(.custom("Iowan Old Style", size: titleSize))
                        .minimumScaleFactor(0.6)
                    if showsNotice {
                        Text(glance.isLocal ? glance.notice : "From Japan's calendar")
                            .font(.callout)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(spacing: 0) {
                    ForEach(Array(glance.kanji.enumerated()), id: \.offset) { Text(String($0.element)) }
                }
                .font(.custom("Hiragino Mincho ProN", size: titleSize * 0.62))
                .foregroundStyle(accent)
                .accessibilityHidden(true)
            }
            Spacer(minLength: 0)
            if showsRuler {
                YearRuler(current: glance.koId, total: glance.koTotal, ink: Color(hex: swatch.ink), accent: accent)
                    .frame(height: 22)
            }
            HStack {
                Text(glance.dates)
                Spacer()
                if let weather = glance.weather { Text(weather) }
            }
            .font(.caption)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
        }
        .foregroundStyle(Color(hex: swatch.ink))
    }
}
