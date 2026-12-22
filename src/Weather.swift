import Foundation

// Fixed public city coordinates. Nothing from a WebKit message, file path,
// agent session or the Mac's location settings is used to form this request.
struct LisbonReading: Codable {
    let time: Double
    let temperature_2m: Double
    let weather_code: Int
    let precipitation: Double
    let cloud_cover: Int
    let wind_speed_10m: Double
    let wind_direction_10m: Int
    private struct Envelope: Decodable {
        let latitude, longitude: Double
        let current: LisbonReading
    }
    static let endpoint = URL(string:"https://api.open-meteo.com/v1/forecast?latitude=38.72&longitude=-9.14&current=temperature_2m,weather_code,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m&timeformat=unixtime")!
    static let codes:Set<Int> = [0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99]
    func valid(at now:Double, maxAge:Double) -> Bool {
        (now-maxAge...now+120).contains(time) && (-60...60).contains(temperature_2m) &&
        Self.codes.contains(weather_code) && (0...100).contains(cloud_cover) &&
        (0...1000).contains(precipitation) && (0...500).contains(wind_speed_10m) &&
        (0...360).contains(wind_direction_10m)
    }
    static func parse(_ data:Data, at now:Double) -> LisbonReading? {
        guard data.count<=32768, let decoded=try? JSONDecoder().decode(Envelope.self,from:data),
              abs(decoded.latitude-38.72)<0.3,abs(decoded.longitude+9.14)<0.3,
              decoded.current.valid(at:now,maxAge:1800) else {return nil}
        return decoded.current
    }
    var display:[String:Any] {
        ["time":time,"temperature":temperature_2m,"code":weather_code,"mm":precipitation,
         "cover":cloud_cover,"wind":wind_speed_10m,"direction":wind_direction_10m]
    }
}
private final class FixedDestination:NSObject,URLSessionTaskDelegate {
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,
                    newRequest request:URLRequest,completionHandler:@escaping (URLRequest?)->Void) {
        completionHandler(nil)
    }
}
struct LisbonCache:Codable {
    static let interval:TimeInterval=15*60
    static let lifetime:TimeInterval=60*60
    var lastAttempt:TimeInterval = 0
    var reading:LisbonReading?
    var failed=false
    func next(at now:Double) -> Double {
        lastAttempt<=0 || lastAttempt>now ? now : max(now,lastAttempt+Self.interval)
    }
    func packet(at now:Double,enabled:Bool,loading:Bool)->[String:Any] {
        guard enabled else{return ["enabled":false,"status":"off"]}
        var packet:[String:Any]=["enabled":true,"next":next(at:now),"checked":lastAttempt]
        if let valid=reading,valid.valid(at:now,maxAge:Self.lifetime){
            packet["reading"]=valid.display
            packet["status"]=failed || loading || now-valid.time>1800 ? "cached" : "live"
        }else{packet["status"]=loading ? "loading":"unavailable"}
        return packet
    }
}
// Main-thread state with a separate request task and timer from the local monitor.
final class LisbonWeather {
    private static let key="lisbon.weather.v1"
    private static let offKey="lisbon.weather.off"
    private let defaults:UserDefaults
    private var cache:LisbonCache
    private var enabled:Bool
    private var request: URLSessionDataTask?
    private var timer:Timer?
    private var generation=0
    private var deliver:(([String:Any])->Void)?
    private let session:URLSession
    private let clock:()->TimeInterval
    init(defaults:UserDefaults = .standard, config:URLSessionConfiguration = .ephemeral,
         clock:@escaping ()->TimeInterval = {Date().timeIntervalSince1970}) {
        self.defaults=defaults;self.clock=clock
        self.enabled = defaults.object(forKey:Self.offKey) as? Bool == false
        self.cache=defaults.data(forKey:Self.key).flatMap{try? JSONDecoder().decode(LisbonCache.self,from:$0)} ?? LisbonCache()
        config.timeoutIntervalForRequest=10;config.timeoutIntervalForResource=15
        config.urlCache=nil;config.httpCookieStorage=nil;config.httpShouldSetCookies=false
        config.urlCredentialStorage=nil;config.requestCachePolicy = .reloadIgnoringLocalCacheData
        self.session=URLSession(configuration:config,delegate:FixedDestination(),delegateQueue:nil)
    }
    func start(_ send:@escaping ([String:Any])->Void){deliver=send;refreshIfDue()}
    func setEnabled(_ on:Bool){
        guard enabled != on else {return}
        enabled=on;defaults.set(!on,forKey:Self.offKey)
        if !on {generation+=1;request?.cancel();request=nil;timer?.invalidate();timer=nil}
        else if cache.reading==nil || cache.failed {cache.lastAttempt=0}
        refreshIfDue()
    }
    private func send(){
        deliver?(cache.packet(at:clock(),enabled:enabled,loading:request != nil))
    }
    func refreshIfDue(){
        timer?.invalidate();timer=nil
        guard enabled else{send();return}
        let now=clock()
        if request==nil && cache.next(at:now)<=now {
            generation+=1
            let current=generation
            cache.lastAttempt=now
            let task=session.dataTask(with:LisbonReading.endpoint){[weak self] data,response,error in
                DispatchQueue.main.async {
                    guard let self=self,self.generation==current,self.enabled else{return}
                    self.request=nil
                    if error==nil,let http=response as? HTTPURLResponse,http.statusCode==200,
                       let data=data,let reading=LisbonReading.parse(data,at:self.clock()){
                        self.cache.reading=reading;self.cache.failed=false
                    }else{self.cache.failed=true}
                    if let encoded=try? JSONEncoder().encode(self.cache){self.defaults.set(encoded,forKey:Self.key)}
                    self.send()
                }
            }
            request=task;task.resume()
        }
        let seconds=max(1,cache.next(at:now)-now)
        let t=Timer(timeInterval:seconds,repeats:false){[weak self] _ in self?.refreshIfDue()}
        RunLoop.main.add(t,forMode:.common);timer=t
        send()
    }
    deinit{timer?.invalidate();session.invalidateAndCancel()}
}
