import Foundation
final class Stub: URLProtocol {
    static var requests:[URLRequest]=[]
    static var errorMode=false
    static var now:Double=1797765300
    override class func canInit(with request:URLRequest)->Bool {true}
    override class func canonicalRequest(for request:URLRequest)->URLRequest {request}
    override func startLoading(){
        Self.requests.append(request)
        if Self.errorMode {client?.urlProtocol(self,didFailWithError:URLError(.notConnectedToInternet));return}
        let body=Data("""
        {"latitude":38.746044,"longitude":-9.175565,"current":{"time":\(Int(Self.now)),"temperature_2m":14.5,"weather_code":63,"precipitation":1.2,"cloud_cover":90,"wind_speed_10m":19.6,"wind_direction_10m":334}}
        """.utf8)
        client?.urlProtocol(self,didReceive:HTTPURLResponse(url:request.url!,statusCode:200,httpVersion:"HTTP/1.1",headerFields:[:])!,cacheStoragePolicy:.notAllowed)
        client?.urlProtocol(self,didLoad:body)
        client?.urlProtocolDidFinishLoading(self)
    }
    override func stopLoading(){}
}
func check(_ value:Bool,_ what:String){if !value{fatalError(what)}}
let suite="app.gabriel-inc.test."+UUID().uuidString
let store=UserDefaults(suiteName:suite)!
defer {store.removePersistentDomain(forName:suite)}
let live=CommandLine.arguments.contains("--live")
let config=URLSessionConfiguration.ephemeral
if !live {config.protocolClasses=[Stub.self]}
var packet:[String:Any]=[:]
func readStatus()->String {packet["status"] as? String ?? ""}
func serve(_ until:()->Bool){
    let limit=Date().addingTimeInterval(18)
    while !until() && Date()<limit {_=RunLoop.current.run(mode:.default,before:Date().addingTimeInterval(0.01))}
    check(until(),"timed out")
}
let weather=LisbonWeather(defaults:store,config:config,clock:{live ? Date().timeIntervalSince1970:Stub.now})
weather.start{packet=$0}
check(readStatus()=="off" && Stub.requests.isEmpty,"no requests before opt-in")
weather.setEnabled(true)
serve{readStatus() != "loading"}
if live{
    print("Network",readStatus(), packet["reading"] ?? "none")
    if readStatus() != "live" {exit(1)}
}else{
    check(readStatus()=="live"&&Stub.requests.count==1,"first reading")
    let req=Stub.requests[0]
    check(req.url==LisbonReading.endpoint&&req.httpMethod=="GET"&&req.httpBody==nil,"fixed GET")
    check(req.value(forHTTPHeaderField:"Cookie")==nil&&req.value(forHTTPHeaderField:"Authorization")==nil,"no credentials")
    Stub.now+=899;weather.refreshIfDue();check(Stub.requests.count==1,"not early")
    Stub.now+=1;weather.refreshIfDue();weather.refreshIfDue()
    serve{readStatus()=="live"&&Stub.requests.count==2}
    check((packet["next"] as? Double)==Stub.now+900,"15 minute refresh")
    let other=LisbonWeather(defaults:store,config:config,clock:{Stub.now})
    other.start{packet=$0};check(readStatus()=="live"&&Stub.requests.count==2,"survives relaunch")
    Stub.errorMode=true;Stub.now+=900;weather.refreshIfDue()
    serve{readStatus()=="cached"&&Stub.requests.count==3}
    check(packet["reading"] != nil,"offline reading")
    Stub.now+=2800;weather.refreshIfDue()
    serve{readStatus()=="unavailable"&&Stub.requests.count==4}
    check(packet["reading"]==nil,"stale fallback")
    weather.setEnabled(false);Stub.now+=1800;weather.refreshIfDue()
    check(readStatus()=="off"&&Stub.requests.count==4,"switch disables requests")
    Stub.errorMode=false;weather.setEnabled(true)
    serve{readStatus()=="live"&&Stub.requests.count==5}
    let bad=LisbonReading(time:Stub.now,temperature_2m:14,weather_code:999,precipitation:0,cloud_cover:74,wind_speed_10m:5,wind_direction_10m:180)
    check(!bad.valid(at:Stub.now,maxAge:3600),"unknown weather code")
    check(LisbonReading.parse(Data("{}".utf8),at:Stub.now)==nil,"missing fields")
    print("PASS: fixed request, timing, deduplication, cache, failure, expiry, opt-out, recovery, validation")
}
