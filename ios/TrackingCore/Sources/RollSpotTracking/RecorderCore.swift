import Foundation

public struct TrackFix: Codable {
    public var lat: Double, lng: Double, time: Double, accuracy: Double
    public var altitude: Double?, altitudeAccuracy: Double?
    public var segment: Int
    public init(lat: Double, lng: Double, time: Double, accuracy: Double, altitude: Double? = nil, altitudeAccuracy: Double? = nil, segment: Int = 0) {
        self.lat = lat; self.lng = lng; self.time = time; self.accuracy = accuracy
        self.altitude = altitude; self.altitudeAccuracy = altitudeAccuracy; self.segment = segment
    }
}
public struct TrackWaypoint: Codable {
    public var id: String, kind: String
    public var lat: Double, lng: Double, time: Double
    public var photo: String?
}
public struct TrackDraft: Codable {
    public var id: String, status: String
    public var started_at: Double, elapsed_ms: Double, resumed_at: Double?
    public var segment: Int
    public var fixes: [TrackFix], waypoints: [TrackWaypoint]
}
public enum RecordingError: LocalizedError {
    case invalid(String)
    public var errorDescription: String? { if case let .invalid(message) = self { return message }; return nil }
}
private struct JournalEntry: Codable {
    var draft: TrackDraft?
    var fix: TrackFix?
    var replace: Bool?
}

// Persist before exposing a fix: no WebView or network is needed for durability.
public final class RecorderCore {
    public private(set) var draft: TrackDraft?
    private let file: URL
    private var pendingTruncation: UInt64?
    private let encoder = JSONEncoder()
    // Fault-injection seam: reproduce short writes without filling the device disk.
    var writeJournalData: (FileHandle, Data) throws -> Void = { try $0.write(contentsOf: $1) }
    public init(directory: URL) throws {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        file = directory.appendingPathComponent("recording.jsonl")
        if FileManager.default.fileExists(atPath: file.path) {
            let data = try Data(contentsOf: file)
            let lines = data.split(separator: 10, omittingEmptySubsequences: true)
            var truncated = false
            for (index, line) in lines.enumerated() {
                do {
                    let event = try JSONDecoder().decode(JournalEntry.self, from: Data(line))
                    if let state = event.draft { draft = state }
                    if let fix = event.fix, draft != nil {
                        if event.replace == true && !(draft?.fixes.isEmpty ?? true) { draft?.fixes.removeLast() }
                        draft?.fixes.append(fix); draft?.segment = fix.segment
                    }
                } catch {
                    // A crash can interrupt only the final append; never hide earlier corruption.
                    guard index == lines.count - 1, data.last != 10 else { throw error }
                    let handle = try FileHandle(forWritingTo: file)
                    try handle.truncate(atOffset: UInt64(data.count - line.count)); try handle.synchronize(); try handle.close()
                    truncated = true
                }
            }
            if !data.isEmpty, data.last != 10, !truncated {
                let handle = try FileHandle(forWritingTo: file)
                try handle.seekToEnd(); try handle.write(contentsOf: Data([10])); try handle.synchronize(); try handle.close()
            }
            if var state = draft, state.status == "recording" {
                let until = state.fixes.last?.time ?? state.started_at
                state.elapsed_ms += max(0, until - (state.resumed_at ?? until))
                state.resumed_at = nil; state.status = "paused"
                try commit(state)
            }
        }
    }
    private func append(_ event: JournalEntry) throws {
        var data = try encoder.encode(event); data.append(10)
        if !FileManager.default.fileExists(atPath: file.path) {
            guard FileManager.default.createFile(atPath: file.path, contents: nil) else { throw RecordingError.invalid("Cannot create recording journal") }
            #if os(iOS)
            try FileManager.default.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: file.path)
            #endif
            var values = URLResourceValues(); values.isExcludedFromBackup = true
            var url = file; try url.setResourceValues(values)
        }
        let handle = try FileHandle(forWritingTo: file)
        defer { try? handle.close() }
        if let offset = pendingTruncation {
            try handle.truncate(atOffset: offset); try handle.synchronize()
            pendingTruncation = nil
        }
        let offset = try handle.seekToEnd()
        do { try writeJournalData(handle, data); try handle.synchronize() }
        catch { pendingTruncation = offset; throw error }
    }
    private func commit(_ state: TrackDraft) throws {
        try append(JournalEntry(draft: state)); draft = state
    }
    public func control(_ action: String, now: Double) throws {
        if action == "discard" {
            if FileManager.default.fileExists(atPath: file.path) { try FileManager.default.removeItem(at: file) }
            pendingTruncation = nil; draft = nil; return
        }
        if action == "start" {
            guard draft == nil else { throw RecordingError.invalid("Save or discard the current recording first") }
            try commit(TrackDraft(id: UUID().uuidString.lowercased(), status: "recording", started_at: now, elapsed_ms: 0, resumed_at: now, segment: 0, fixes: [], waypoints: [])); return
        }
        guard var state = draft else { throw RecordingError.invalid("No recording") }
        if action == "resume" {
            guard state.status == "paused" else { throw RecordingError.invalid("Only a paused recording can resume") }
            state.status = "recording"; state.resumed_at = now; state.segment += 1
        } else if action == "pause" || action == "stop" {
            guard state.status != "stopped" else { throw RecordingError.invalid("Recording already stopped") }
            if let resumed = state.resumed_at { state.elapsed_ms += max(0, now - resumed) }
            state.resumed_at = nil; state.status = action == "stop" ? "stopped" : "paused"
        } else { throw RecordingError.invalid("Unknown recording action") }
        try commit(state)
    }
    @discardableResult public func accept(_ input: TrackFix, now: Double) throws -> TrackFix? {
        guard var state = draft, state.status == "recording", input.lat.isFinite, input.lng.isFinite,
              abs(input.lat) <= 90, abs(input.lng) <= 180, input.time.isFinite,
              input.time >= (state.resumed_at ?? state.started_at), input.time <= now + 5000,
              now - input.time <= 15000, input.accuracy.isFinite, input.accuracy >= 0, input.accuracy <= 35 else { return nil }
        guard state.fixes.count < 100000 else { throw RecordingError.invalid("Recording limit reached; stop and save this tour") }
        var fix = input; fix.segment = state.segment
        var replace = false
        if let last = state.fixes.last {
            guard fix.time > last.time else { return nil }
            let gap = fix.time - last.time
            if last.segment == state.segment {
                let distance = Self.distance(last, fix)
                if gap > 60000 { fix.segment += 1 }
                else if distance / (gap / 1000) > 15 { return nil }
                else if distance < max(3, min(last.accuracy, fix.accuracy) * 0.3) {
                    fix.lat = last.lat; fix.lng = last.lng; replace = true
                }
            }
        }
        try append(JournalEntry(fix: fix, replace: replace))
        if replace { state.fixes.removeLast() }
        state.fixes.append(fix); state.segment = fix.segment; draft = state
        return fix
    }
    public func pin(kind: String, now: Double) throws {
        guard var state = draft, state.status == "recording", let fix = state.fixes.last,
              fix.segment == state.segment, now - fix.time <= 30000 else { throw RecordingError.invalid("Wait for a recent GPS fix before adding a waypoint") }
        guard ["bank", "transition", "smooth", "hazard", "covered"].contains(kind), state.waypoints.count < 100 else { throw RecordingError.invalid("Invalid waypoint or maximum 100 waypoints reached") }
        state.waypoints.append(TrackWaypoint(id: UUID().uuidString.lowercased(), kind: kind, lat: fix.lat, lng: fix.lng, time: now))
        try commit(state)
    }
    public func photo(id: String, value: String) throws {
        guard var state = draft, let index = state.waypoints.firstIndex(where: { $0.id == id }),
              value.hasPrefix("data:image/webp;base64,"), value.utf8.count <= 2800000 else { throw RecordingError.invalid("Invalid waypoint photo") }
        guard state.waypoints[index].photo != nil || state.waypoints.filter({ $0.photo != nil }).count < 3 else { throw RecordingError.invalid("Maximum 3 photos per tour") }
        state.waypoints[index].photo = value; try commit(state)
    }
    public func halt(now: Double) {
        guard var state = draft, state.status == "recording" else { return }
        if let resumed = state.resumed_at { state.elapsed_ms += max(0, now - resumed) }
        state.resumed_at = nil; state.status = "paused"; draft = state
    }
    public static func distance(_ a: TrackFix, _ b: TrackFix) -> Double {
        let rad = Double.pi / 180
        let h = pow(sin((b.lat-a.lat)*rad/2),2) + cos(a.lat*rad)*cos(b.lat*rad)*pow(sin((b.lng-a.lng)*rad/2),2)
        return 12742000 * asin(min(1,sqrt(h)))
    }
}
