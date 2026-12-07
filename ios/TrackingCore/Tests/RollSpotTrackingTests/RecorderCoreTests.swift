import XCTest
@testable import RollSpotTracking
final class RecorderCoreTests: XCTestCase {
    private func directory() -> URL { FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString) }
    func testPauseRecoveryAndWaypoints() throws {
        let dir = directory(); defer { try? FileManager.default.removeItem(at: dir) }
        let core = try RecorderCore(directory: dir)
        try core.control("start", now: 100000)
        XCTAssertNotNil(try core.accept(TrackFix(lat:50.95,lng:6.98,time:100000,accuracy:5),now:100000))
        XCTAssertNotNil(try core.accept(TrackFix(lat:50.95,lng:6.981,time:110000,accuracy:5),now:110000))
        try core.pin(kind:"bank",now:111000)
        try core.control("pause",now:120000)
        try core.control("resume",now:200000)
        XCTAssertNotNil(try core.accept(TrackFix(lat:50.95,lng:7.1,time:201000,accuracy:5),now:201000))
        let recovered = try RecorderCore(directory:dir)
        XCTAssertEqual(recovered.draft?.status,"paused")
        XCTAssertEqual(recovered.draft?.elapsed_ms,21000)
        XCTAssertEqual(recovered.draft?.fixes.count,3)
        XCTAssertEqual(recovered.draft?.fixes.last?.segment,1)
        XCTAssertEqual(recovered.draft?.waypoints.count,1)
    }
    func testQualityStationaryRefreshAndGap() throws {
        let dir=directory();defer{try? FileManager.default.removeItem(at:dir)}
        let core=try RecorderCore(directory:dir);try core.control("start",now:100000)
        _=try core.accept(TrackFix(lat:50.95,lng:6.98,time:100000,accuracy:5),now:100000)
        XCTAssertNil(try core.accept(TrackFix(lat:50.95,lng:7.98,time:101000,accuracy:5),now:101000))
        XCTAssertNil(try core.accept(TrackFix(lat:50.95,lng:6.981,time:110000,accuracy:80),now:110000))
        _=try core.accept(TrackFix(lat:50.95,lng:6.98,time:120000,accuracy:5),now:120000)
        XCTAssertEqual(core.draft?.fixes.count,1)
        try core.pin(kind:"smooth",now:140000)
        _=try core.accept(TrackFix(lat:50.95,lng:7.1,time:200000,accuracy:5),now:200000)
        XCTAssertEqual(core.draft?.fixes.last?.segment,1)
    }
    func testPartialLastAppendIsTruncatedBeforeFutureWrites() throws {
        let dir=directory();defer{try? FileManager.default.removeItem(at:dir)}
        let core=try RecorderCore(directory:dir);try core.control("start",now:100000)
        _=try core.accept(TrackFix(lat:50.95,lng:6.98,time:100000,accuracy:5),now:100000)
        let handle=try FileHandle(forWritingTo:dir.appendingPathComponent("recording.jsonl"))
        try handle.seekToEnd();try handle.write(contentsOf:Data("{\"fix\":".utf8));try handle.close()
        let recovered=try RecorderCore(directory:dir)
        XCTAssertEqual(recovered.draft?.fixes.count,1)
        try recovered.control("resume",now:200000)
        _=try recovered.accept(TrackFix(lat:50.95,lng:6.99,time:200000,accuracy:5),now:200000)
        XCTAssertEqual(try RecorderCore(directory:dir).draft?.fixes.count,2)
    }
    func testShortWriteThenResumeKeepsTheJournalRecoverable() throws {
        let dir=directory();defer{try? FileManager.default.removeItem(at:dir)}
        let core=try RecorderCore(directory:dir);try core.control("start",now:100000)
        _=try core.accept(TrackFix(lat:50.95,lng:6.98,time:100000,accuracy:5),now:100000)
        let write=core.writeJournalData
        core.writeJournalData={handle,data in
            try handle.write(contentsOf:Data(data.prefix(12)))
            throw RecordingError.invalid("Simulated disk failure")
        }
        XCTAssertThrowsError(try core.control("pause",now:110000))
        core.halt(now:110000)
        core.writeJournalData=write
        try core.control("resume",now:200000)
        _=try core.accept(TrackFix(lat:50.95,lng:6.99,time:200000,accuracy:5),now:200000)
        let recovered=try RecorderCore(directory:dir)
        XCTAssertEqual(recovered.draft?.fixes.count,2)
        XCTAssertEqual(recovered.draft?.status,"paused")
    }
    func testDiscardAfterShortWriteStartsWithACleanJournal() throws {
        let dir=directory();defer{try? FileManager.default.removeItem(at:dir)}
        let core=try RecorderCore(directory:dir);try core.control("start",now:100000)
        let write=core.writeJournalData
        core.writeJournalData={handle,data in
            try handle.write(contentsOf:Data(data.prefix(12)))
            throw RecordingError.invalid("Simulated disk failure")
        }
        XCTAssertThrowsError(try core.control("pause",now:110000))
        core.writeJournalData=write
        try core.control("discard",now:120000)
        try core.control("start",now:200000)
        _=try core.accept(TrackFix(lat:50.95,lng:6.98,time:200000,accuracy:5),now:200000)
        XCTAssertEqual(try RecorderCore(directory:dir).draft?.fixes.count,1)
    }
    func testDiscardAndStorageFailure() throws {
        let dir=directory();defer{try? FileManager.default.removeItem(at:dir)}
        let core=try RecorderCore(directory:dir);try core.control("start",now:100000)
        try core.control("discard",now:100001)
        XCTAssertNil(try RecorderCore(directory:dir).draft)
        try FileManager.default.removeItem(at:dir)
        XCTAssertThrowsError(try core.control("start",now:200000))
        XCTAssertNil(core.draft)
    }
}
