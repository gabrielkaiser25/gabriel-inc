import Foundation

// Use the reference city for the Mac's time zone. No location access or network.
struct CityClock {
    private static let table: [String:[Double]] = {
        guard let zones=try? String(contentsOfFile:"/usr/share/zoneinfo/zone.tab",encoding:.utf8) else {return [:]}
        var entries:[String:[Double]]=[:]
        for line in zones.split(separator:"\n") where !line.hasPrefix("#") {
            let fields=line.split(separator:"\t")
            guard fields.count>=3,let pair=parse(String(fields[1])) else {continue}
            entries[String(fields[2])]=pair
        }
        return entries
    }()
    static func parse(_ combined:String) -> [Double]? {
        func angle(_ part:Substring,width:Int) -> Double? {
            guard part.count==width+3 || part.count==width+5,
                  part.first=="+" || part.first=="-",
                  let d=Double(part.dropFirst().prefix(width)),
                  let m=Double(part.dropFirst(1+width).prefix(2)),
                  let s=Double(part.count==width+5 ? String(part.suffix(2)):"0"),
                  m<60, s<60 else {return nil}
            return (part.first=="-" ? -1:1)*(d+m/60+s/3600)
        }
        guard let i=combined.dropFirst().firstIndex(where:{$0=="+" || $0=="-"}),
              let lat=angle(combined[..<i],width:2),let lon=angle(combined[i...],width:3),
              abs(lat)<=90,abs(lon)<=180 else {return nil}
        return [lat,lon]
    }
    static func reference(zone:String=TimeZone.autoupdatingCurrent.identifier) -> [String:Any] {
        let coords=table[zone] ?? []
        let city=zone.split(separator:"/").last.map{String($0).replacingOccurrences(of:"_",with:" ")} ?? ""
        return ["zone":zone,"name":city,"coords":coords]
    }
}
