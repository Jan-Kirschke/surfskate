import Foundation
import UIKit
import Capacitor
import CoreLocation
import RollSpotTracking

class RollSpotViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(RollSpotRecorder()) }
}

@objc(RollSpotRecorder)
public class RollSpotRecorder: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "RollSpotRecorder"
    public let jsName = "RollSpotRecorder"
    public let pluginMethods: [CAPPluginMethod] = ["getState", "control", "waypoint", "photo", "locate", "exportFile"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private let manager = CLLocationManager()
    private var core: RecorderCore?
    private var loadError: Error?
    private var pendingControl: (CAPPluginCall, String)?
    private var pendingLocations: [CAPPluginCall] = []
    private var recent: CLLocation?
    private var now: Double { Date().timeIntervalSince1970 * 1000 }
    public override func load() {
        do {
            // Keep the installed journal path so existing recordings survive the display-name change.
            let directory = try FileManager.default.url(for:.applicationSupportDirectory,in:.userDomainMask,appropriateFor:nil,create:true).appendingPathComponent("RollSpot",isDirectory:true)
            core = try RecorderCore(directory:directory)
        } catch { loadError = error }
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = kCLDistanceFilterNone
        manager.activityType = .fitness
        manager.pausesLocationUpdatesAutomatically = false
        manager.showsBackgroundLocationIndicator = true
    }
    private func value<T: Encodable>(_ value:T) throws -> JSObject {
        let data = try JSONEncoder().encode(value)
        guard let dictionary = try JSONSerialization.jsonObject(with:data) as? [String:Any],
              let result = JSTypes.coerceDictionaryToJSObject(dictionary) else { throw RecordingError.invalid("Cannot encode recording") }
        return result
    }
    private func state() throws -> JSObject {
        guard let core = core else { throw loadError ?? RecordingError.invalid("Recording storage unavailable") }
        guard let draft = core.draft else { return ["draft": NSNull()] }
        var dict = try value(draft)
        if draft.resumed_at == nil { dict["resumed_at"] = NSNull() }
        dict["fixes"] = try draft.fixes.map { fix -> JSObject in
            var point = try value(fix)
            point["altitude"] = fix.altitude.map { $0 as JSValue } ?? NSNull()
            point["altitudeAccuracy"] = fix.altitudeAccuracy.map { $0 as JSValue } ?? NSNull()
            return point
        }
        return ["draft":dict]
    }
    private func failed(_ error: Error, call: CAPPluginCall? = nil) {
        call?.reject(error.localizedDescription)
        notifyListeners("change",data:["error":error.localizedDescription])
    }
    @objc func getState(_ call:CAPPluginCall) { DispatchQueue.main.async { do { call.resolve(try self.state()) } catch { self.failed(error,call:call) } } }
    @objc func control(_ call:CAPPluginCall) {
        DispatchQueue.main.async {
            let action=call.getString("action") ?? ""
            if action == "start" || action == "resume" {
                guard self.pendingControl == nil else { call.reject("A location permission request is already pending");return }
                self.pendingControl=(call,action);self.authorize()
            } else { self.perform(call,action:action) }
        }
    }
    private func authorize() {
        guard CLLocationManager.locationServicesEnabled() else { rejectPending("Enable Location Services in Settings");return }
        switch manager.authorizationStatus {
        case .notDetermined: manager.requestWhenInUseAuthorization()
        case .authorizedAlways,.authorizedWhenInUse:
            guard manager.accuracyAuthorization == .fullAccuracy else { rejectPending("Enable Precise Location for Surfskate in Settings");return }
            if let (call,action)=pendingControl { pendingControl=nil;perform(call,action:action) }
            if !pendingLocations.isEmpty && core?.draft?.status != "recording" { manager.requestLocation() }
        default: rejectPending("Location permission denied. Enable location for Surfskate in Settings.")
        }
    }
    private func rejectPending(_ message:String) {
        pendingControl?.0.reject(message);pendingControl=nil
        for call in pendingLocations { call.reject(message) };pendingLocations=[]
    }
    private func perform(_ call:CAPPluginCall,action:String) {
        do {
            guard let core=core else { throw loadError ?? RecordingError.invalid("Recording storage unavailable") }
            try core.control(action,now:now)
            if core.draft?.status == "recording" {
                manager.allowsBackgroundLocationUpdates=true;manager.startUpdatingLocation()
            } else { manager.stopUpdatingLocation();manager.allowsBackgroundLocationUpdates=false }
            let result=try state();call.resolve(result);notifyListeners("change",data:result)
        } catch {
            if ["pause","stop","discard"].contains(action) {
                manager.stopUpdatingLocation();manager.allowsBackgroundLocationUpdates=false;core?.halt(now:now)
                if let result=try? state() { notifyListeners("change",data:result) }
            }
            failed(error,call:call)
        }
    }
    @objc func waypoint(_ call:CAPPluginCall) {
        DispatchQueue.main.async { do {
            guard let core=self.core else { throw RecordingError.invalid("Recording storage unavailable") }
            try core.pin(kind:call.getString("kind") ?? "",now:self.now)
            let result=try self.state();call.resolve(result);self.notifyListeners("change",data:result)
        } catch { self.failed(error,call:call) } }
    }
    @objc func photo(_ call:CAPPluginCall) {
        DispatchQueue.main.async { do {
            guard let core=self.core else { throw RecordingError.invalid("Recording storage unavailable") }
            try core.photo(id:call.getString("id") ?? "",value:call.getString("photo") ?? "")
            let result=try self.state();call.resolve(result);self.notifyListeners("change",data:result)
        } catch { self.failed(error,call:call) } }
    }
    @objc func locate(_ call:CAPPluginCall) {
        DispatchQueue.main.async {
            if let p=self.recent,Date().timeIntervalSince(p.timestamp)<5,p.horizontalAccuracy>=0,p.horizontalAccuracy<=35 { call.resolve(["lat":p.coordinate.latitude,"lng":p.coordinate.longitude]);return }
            self.pendingLocations.append(call);self.authorize()
            DispatchQueue.main.asyncAfter(deadline: .now()+15) {
                if let index=self.pendingLocations.firstIndex(where:{$0 === call}) { self.pendingLocations.remove(at:index);call.reject("GPS timeout; try outdoors") }
            }
        }
    }
    public func locationManagerDidChangeAuthorization(_ manager:CLLocationManager) {
        if manager.authorizationStatus == .denied || manager.authorizationStatus == .restricted {
            manager.stopUpdatingLocation();manager.allowsBackgroundLocationUpdates=false
            if core?.draft?.status == "recording" {
                do { try core?.control("pause",now:now) } catch { core?.halt(now:now) }
            }
            rejectPending("Location permission revoked")
            if let result=try? state() { notifyListeners("change",data:result.merging(["error":"Location permission revoked; recording paused"],uniquingKeysWith:{$1})) }
        } else if pendingControl != nil || !pendingLocations.isEmpty { authorize() }
    }
    public func locationManager(_ manager:CLLocationManager,didUpdateLocations locations:[CLLocation]) {
        for p in locations {
            recent=p
            if p.horizontalAccuracy>=0,p.horizontalAccuracy<=35,abs(Date().timeIntervalSince(p.timestamp))<15 {
                for call in pendingLocations { call.resolve(["lat":p.coordinate.latitude,"lng":p.coordinate.longitude]) };pendingLocations=[]
            }
            do {
                let fix=TrackFix(lat:p.coordinate.latitude,lng:p.coordinate.longitude,time:p.timestamp.timeIntervalSince1970*1000,accuracy:p.horizontalAccuracy,altitude:p.verticalAccuracy>=0 ? p.altitude:nil,altitudeAccuracy:p.verticalAccuracy>=0 ? p.verticalAccuracy:nil)
                let count = core?.draft?.fixes.count ?? 0
                if let accepted = try core?.accept(fix,now:now) {
                    var point = try value(accepted)
                    point["altitude"] = accepted.altitude.map { $0 as JSValue } ?? NSNull()
                    point["altitudeAccuracy"] = accepted.altitudeAccuracy.map { $0 as JSValue } ?? NSNull()
                    notifyListeners("change",data:["fix":point,"replace":core?.draft?.fixes.count == count])
                }
            } catch {
                manager.stopUpdatingLocation();manager.allowsBackgroundLocationUpdates=false;core?.halt(now:now)
                if let result=try? state() { notifyListeners("change",data:result.merging(["error":"Local recording failed: \(error.localizedDescription). Acquisition stopped."],uniquingKeysWith:{$1})) }
            }
        }
    }
    @objc func exportFile(_ call:CAPPluginCall) {
        DispatchQueue.main.async { do {
            let name=call.getString("name") ?? "",content=call.getString("content") ?? ""
            guard ["surfskate.gpx","surfskate.geojson","rollspot.gpx","rollspot.geojson"].contains(name),content.utf8.count<=10000000 else { throw RecordingError.invalid("Invalid export") }
            let directory=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString,isDirectory:true)
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            let url=directory.appendingPathComponent(name)
            try content.write(to:url,atomically:true,encoding:.utf8)
            guard let controller=self.bridge?.viewController else { throw RecordingError.invalid("Share view unavailable") }
            let sheet=UIActivityViewController(activityItems:[url],applicationActivities:nil)
            sheet.popoverPresentationController?.sourceView=controller.view
            sheet.popoverPresentationController?.sourceRect=CGRect(x:controller.view.bounds.midX,y:controller.view.bounds.midY,width:1,height:1)
            sheet.completionWithItemsHandler={_,_,_,error in
                try? FileManager.default.removeItem(at:directory)
                if let error=error { call.reject(error.localizedDescription) } else { call.resolve() }
            }
            controller.present(sheet,animated:true)
        } catch { self.failed(error,call:call) } }
    }
    public func locationManager(_ manager:CLLocationManager,didFailWithError error:Error) {
        for call in pendingLocations { call.reject(error.localizedDescription) };pendingLocations=[]
        if (error as? CLError)?.code == .denied {
            manager.stopUpdatingLocation();manager.allowsBackgroundLocationUpdates=false
            do { try core?.control("pause",now:now) } catch { core?.halt(now:now) }
        }
        let result=(try? state()) ?? [:]
        notifyListeners("change",data:result.merging(["error":error.localizedDescription],uniquingKeysWith:{$1}))
    }
}
