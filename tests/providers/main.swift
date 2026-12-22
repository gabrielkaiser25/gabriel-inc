import Foundation
import SQLite3

var checks=0
func check(_ value:Bool,_ why:String) {
    guard value else {print("FAIL",why); exit(1)}
    checks+=1
}
func field(_ obj:Obj, _ key:String)->String {obj[key] as? String ?? ""}
func processes(_ extra:String="",hosts:Bool=true)->ProcessTable {
    var rows="1 0 501 1-01:05:01 S launchd\n"
    if hosts { rows+="""
    10 1 501 10:00 S /Applications/Gemini.app/Contents/MacOS/Gemini
    11 10 501 10:00 S /Applications/Agent Tools/agy
    12 11 501 10:00 S /bin/bash
    20 1 501 10:23 S /Applications/Grok Bot.app/Contents/Helpers/grok-agents
    21 20 501 10:23 S /bin/zsh

    """ }
    return ProcessTable(Data((rows+extra).utf8),uid:501)
}
let epoch=1797800400.0
let turn=GeminiState(key:"hidden-session",status:"RUNNING",modified:epoch)
let pulse=GrokPulse(pid:20,turnRunningSessions:1,savedAtMs:epoch*1000)
let monitor=LocalActivity()
// Replay only changes in the two 90-second tests. All times are offsets in seconds.
// t, Gemini running, Gemini command, Grok command, heartbeat time, delayed count, last session change
let trace:[(Int,Int,Int,Int,Int,Int,Int)]=[
    (0, 0, 0, 0, -3, 0, -120),
    (16, 1, 0, 0, -3, 0, -120),
    (18, 1, 0, 0, -3, 0, 18),
    (19, 1, 0, 0, -3, 0, 19),
    (23, 1, 0, 0, -3, 0, 22),
    (27, 1, 1, 0, -3, 0, 22),
    (33, 1, 1, 1, -3, 0, 22),
    (56, 0, 1, 1, -3, 0, 22),
    (57, 0, 1, 1, 57, 0, 22),
    (117, 1, 0, 1, 117, 1, 22),
    (123, 1, 0, 0, 117, 1, 123),
    (124, 0, 0, 0, 117, 1, 124),
    (177, 0, 0, 0, 177, 1, 124),
    (237, 0, 0, 0, 237, 0, 124),
]
var seen=[String:String]()
for (t,running,gem,grok,stamp,count,change) in trace {
    let extra=(gem==1 ? "13 12 501 00:01 S /bin/sleep\n":"")+(grok==1 ? "22 21 501 00:01 S sleep\n":"")
    let report=GrokPulse(pid:20,turnRunningSessions:count,savedAtMs:(epoch+Double(stamp))*1000)
    let s=monitor.combine(processes(extra),at:epoch+Double(t),gem:running==1 ? [turn]:[],pulse:report,updated:epoch+Double(change))
    let expected=(16..<124).contains(t) ? ((33..<123).contains(t) ? ["Gemini","Grok"]:["Gemini"]):[]
    check(s.agents.map{field($0,"vendor")}==expected,"seats at +\(t)")
    check(field(s.grok,"state")==((123..<237).contains(t) ? "delayed":"connected"),"pulse at +\(t)")
    check((s.grok["recent"] as? Bool ?? false) == (t-change<=20),"recent update at +\(t)")
    for agent in s.agents {
        let v=field(agent,"vendor"),key=field(agent,"id")
        check(!key.isEmpty && (seen[v] ?? key)==key,"stable identity at +\(t)")
        seen[v]=key
    }
}
print("Replayed",trace.count,"signal transitions. Gemini held one seat from +16 to +124, Grok from +33 to +123.")
let proc=processes("""
30 1 501 00:01 S sleep
31 10 501 00:20 S node
32 11 502 00:04 S sleep
33 20 501 00:10 Z git
34 20 501 00:01 S /usr/bin/test-mcp-server
35 34 501 00:01 S sleep
36 20 501 00:01 S claude
37 36 501 00:01 S pytest
38 21 501 20:01 S node
""")
check(proc.ages["1"]==90301 && proc.readable,"time format")
check(proc.jobs(.gemini).isEmpty && proc.jobs(.grok).isEmpty,"ignore unrelated and idle processes")
let tasks=processes("22 21 501 00:01 S python3.13\n23 22 501 00:01 S pytest\n24 20 501 00:01 S make\n")
let grouped=monitor.combine(tasks,at:epoch,gem:[],pulse:nil)
check(grouped.agents.count==1 && field(grouped.agents[0],"toolDesk")=="Testing","one seat for nested tasks")
check(grouped.agents[0]["branches"] as? Int == 2,"two tool branches")
check(field(grouped.grok,"state")=="toolsOnly","unavailable counter")
check(!pulse.isFresh(epoch+86,roots:["20"]) && !pulse.isFresh(epoch-5,roots:["20"]),"outdated or future counter")
check(!pulse.isFresh(epoch,roots:["21"]) && !pulse.isFresh(epoch,roots:["20"],exitAt:epoch),"mismatched or exited host")
let blank=processes()
let pending=GeminiState(key:"other",status:"WAITING_FOR_USER",modified:epoch)
let pair=monitor.combine(blank,at:epoch,gem:[turn,pending],pulse:nil)
check(pair.agents.count==2 && pair.agents.filter{field($0,"status")=="waiting"}.count==1,"two Gemini sessions")
check(monitor.combine(blank,at:epoch+6,gem:nil,pulse:nil).agents.count==2,"brief read error")
check(monitor.combine(blank,at:epoch+8,gem:nil,pulse:nil).agents.isEmpty,"read error grace expired")
check(field(monitor.combine(blank,at:epoch+301,gem:[turn],pulse:nil).agents[0],"status")=="quiet","quiet signal")
let stale=monitor.combine(blank,at:epoch+1201,gem:[turn],pulse:nil)
check(stale.agents.isEmpty && field(stale.gemini,"state")=="uncertain","stale session")
let closed=monitor.combine(processes(hosts:false),at:epoch,gem:[turn],pulse:pulse)
check(closed.agents.isEmpty && field(closed.grok,"state")=="closed" && field(closed.gemini,"state")=="closed","hosts gone")
check(field(monitor.combine(ProcessTable(),at:epoch,gem:[turn],pulse:pulse).gemini,"state")=="offline","unreadable processes")

// Exercise the file readers against an isolated home, including committed WAL changes.
func checkReaders() throws {
    let fm=FileManager.default
    let root=URL(fileURLWithPath:fm.currentDirectoryPath).appendingPathComponent("build").appendingPathComponent("office tests "+UUID().uuidString)
    let db=root.appendingPathComponent(".gemini/antigravity/conversation_summaries.db")
    let life=root.appendingPathComponent(".grok/agent-host-daemon/lifecycle")
    try fm.createDirectory(at:db.deletingLastPathComponent(),withIntermediateDirectories:true)
    defer {try? fm.removeItem(at:root)}
    try fm.createDirectory(at:life,withIntermediateDirectories:true)
    let activity=LocalActivity(home:root)
    let missing=activity.poll(blank,at:epoch)
    check(!fm.fileExists(atPath:db.path) && field(missing.gemini,"state")=="toolsOnly","missing database stays missing")
    var handle:OpaquePointer?
    check(sqlite3_open(db.path,&handle)==SQLITE_OK,"create fixture")
    defer {sqlite3_close(handle)}
    func sql(_ query:String){check(sqlite3_exec(handle,query,nil,nil,nil)==SQLITE_OK,"fixture setup")}
    sql("""
        CREATE TABLE conversation_summaries (conversation_id TEXT, status TEXT, last_modified_time TEXT, title TEXT);
        INSERT INTO conversation_summaries VALUES ('hidden-session','CASCADE_RUN_STATUS_RUNNING','2026-12-20 21:04:40.311082+00:00','hidden-title');
        INSERT INTO conversation_summaries VALUES ('hidden-idle','CASCADE_RUN_STATUS_IDLE','2026-12-20T21:04:39Z','hidden-text');
        """)
    let stamp=ISO8601DateFormatter().date(from:"2026-12-20T21:04:40Z")!.timeIntervalSince1970+0.311
    let records=GeminiStatusReader.read(db) ?? []
    check(records.count==1 && abs(records[0].modified-stamp)<0.002 && records[0].active,"fractional timestamps and idle filter")
    let report=life.appendingPathComponent("last-memory.json")
    let json:Obj=["pid":20,"turnRunningSessions":1,"savedAtMs":stamp*1000,"text":"hidden-content"]
    try JSONSerialization.data(withJSONObject:json).write(to:report)
    let meta=life.deletingLastPathComponent().appendingPathComponent("sessions/hidden-session/meta.json")
    try fm.createDirectory(at:meta.deletingLastPathComponent(),withIntermediateDirectories:true)
    try Data("invalid-json".utf8).write(to:meta)
    try fm.setAttributes([.modificationDate:Date(timeIntervalSince1970:stamp)],ofItemAtPath:meta.path)
    let read=activity.poll(blank,at:stamp+2)
    check(read.agents.count==1 && field(read.grok,"state")=="delayed" && read.grok["recent"] as? Bool == true,"metadata only")
    let packet:Obj=["agents":read.agents,"gemini":read.gemini,"grok":read.grok]
    let text=String(decoding:try JSONSerialization.data(withJSONObject:packet),as:UTF8.self)
    check(!text.contains("hidden-") && !text.contains("conversation") && !text.contains(root.path),"no private text or IDs sent to WebKit")
    sql("PRAGMA journal_mode=WAL; UPDATE conversation_summaries SET status='CASCADE_RUN_STATUS_IDLE';")
    check(activity.poll(blank,at:stamp+3).agents.isEmpty,"idle through WAL")
    sql("UPDATE conversation_summaries SET status='CASCADE_RUN_STATUS_RUNNING' WHERE conversation_id='hidden-session';")
    check(activity.poll(blank,at:stamp+4).agents.count==1,"running through WAL")
    try Data("truncated".utf8).write(to:report)
    check(GrokPulse.read(life)==nil,"truncated heartbeat")
    let link=root.appendingPathComponent("symlink.db")
    try fm.createSymbolicLink(at:link,withDestinationURL:db)
    check(GeminiStatusReader.read(link)==nil,"skip symlink")
}
try checkReaders()
print(checks,"local activity checks passed")
