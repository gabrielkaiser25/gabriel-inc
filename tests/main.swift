import Foundation
var count=0
func test(_ value:@autoclosure ()->Bool,_ name:String) {
    if !value() {fatalError(name)}
    count+=1
}
func string(_ a:Obj?, _ k:String)->String {a?[k] as? String ?? ""}
let t=Turn("sample")
func event(_ e:String){t.ingest(Data(("{\"type\":\"event_msg\",\"payload\":{"+e+"}}").utf8),now:100)}
func agent(_ at:Double=100) -> Obj? {t.agent("Review a database change",modified:100,now:at)}
test(agent()==nil,"empty")
event(#""type":"task_started","turn_id":"test","started_at":93"#)
test(string(agent(),"status")=="working","turn start")
t.ingest(Data(#"{"type":"turn_context","payload":{"cwd":"/sample/example-dashboard","model":"gpt-6.3-astra","effort":"xhigh"}}"#.utf8),now:100)
test(string(agent(),"project")=="Dashboard" && string(agent(),"model")=="Astra 6.3","model context")
event(#""type":"item_completed","item":{"type":"CommandExecution","command":["uv","run","pytest"],"aggregated_output":"do not emit"}"#)
test(string(agent(),"action")=="Ran tests","action")
event(#""type":"item_completed","item":{"type":"Reasoning","raw_content":"do not emit"}"#)
test(string(agent(),"action")=="Ran tests" && !String(describing:agent()).contains("do not emit"),"no private output")
test(string(agent(405),"status")=="quiet","quiet signal")
test(agent(1310)==nil,"expires")
event(#""type":"task_complete","turn_id":"test""#)
test(agent()==nil,"complete frees seat")
event(#""type":"task_started","turn_id":"next""#)
event(#""type":"turn_aborted","turn_id":"next""#)
test(agent()==nil,"aborted frees seat")
let guardian=Turn("ignore")
guardian.ingest(Data(#"{"type":"session_meta","payload":{"source":{"subagent":{"other":"guardian"}}}}"#.utf8),now:100)
test(guardian.hidden,"skip internal approval helpers")
let parentThread=UUID().uuidString.lowercased()
let junior=Turn("junior")
junior.ingest(Data("""
{"type":"session_meta","payload":{"source":{"subagent":{"thread_spawn":{"parent_thread_id":"\(parentThread)","depth":1}}}}}
""".utf8),now:100)
func juniorEvent(_ kind:String){
    junior.ingest(Data("{\"type\":\"event_msg\",\"payload\":{\"type\":\"\(kind)\",\"turn_id\":\"t\"}}".utf8),now:100)
}
juniorEvent("task_started")
test(string(junior.agent("",modified:100,now:100),"parentId")=="x-"+parentThread,"Codex parent thread")
test(junior.agent("",modified:100,now:1400)==nil && !junior.completed,"expired signal has no report")
juniorEvent("turn_aborted")
test(!junior.completed,"aborted Codex worker has no report")
juniorEvent("task_started");juniorEvent("task_complete")
test(junior.completed && junior.agent("",modified:100,now:100)==nil,"Codex report on finish")
juniorEvent("task_started")
test(!junior.completed,"report resets on resume")
let runner=ProcInfo(pid:"5",parent:"4",exe:"python3.13",line:"python3 -IB /tmp/foo/scripts/ai-review.py --task api_connectors_and_importers --reviewer claude --send demo --json")
let dry=ProcInfo(pid:"9",parent:"4",exe:"python",line:"python scripts/ai-review.py --show-input")
test(runner.isReview && !dry.isReview,"submission only")
let cl=ProcInfo(pid:"6",parent:"5",exe:"claude",line:"claude -p --model claude-opus-5-5 --effort high --restricted --tools --no-session-persistence --settings omit")
let cx=ProcInfo(pid:"7",parent:"5",exe:"codex",line:"codex exec --model gpt-6.3-astra -c model_reasoning_effort=\"xhigh\" --ephemeral")
test(cl.headless && cx.headless,"headless review")
test(string(cl.agent(parent:runner),"task")=="api_connectors_and_importers","review department")
test(string(cl.agent(parent:runner),"model")=="Opus 5.5","reviewer")
test(string(cx.agent(parent:runner),"effort")=="Extra high","effort")
test(claudeSession(["status":"idle","pid":14])==nil,"idle Claude")
test(claudeSession(["status":"idle","state":"done","pid":14])==nil,"closed Claude")
test(string(claudeSession(["status":"busy","pid":14]),"status")=="working","Claude")
test(string(claudeSession(["status":"waiting","waitingFor":"permission prompt","pid":14]),"action")=="Needs approval","approval")
test(string(claudeSession(["kind":"background","state":"blocked","id":"abc"]),"status")=="waiting","background without PID")
test(string(claudeSession(["status":"busy","pid":14,"name":"access token=placeholder"]),"name")=="","title protection")
func checkClaudeWorkers() throws {
    let fm=FileManager.default,now=Date().timeIntervalSince1970
    let home=fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    let project=home.appendingPathComponent(".claude/projects/mock")
    let first=UUID().uuidString,second=UUID().uuidString
    let directory=project.appendingPathComponent(first+"/subagents")
    try fm.createDirectory(at:directory,withIntermediateDirectories:true)
    defer{try? fm.removeItem(at:home)}
    let reader=ClaudeWorkers(homeDirectory:home)
    let chat:Obj=["sessionId":first,"pid":35,"status":"busy","cwd":"/mock/example-dashboard"]
    let other:Obj=["sessionId":second,"status":"busy","cwd":"/mock/elsewhere"]
    func metadata(_ i:Int)->URL {directory.appendingPathComponent("agent-a\(i).meta.json")}
    func log(_ i:Int)->URL {directory.appendingPathComponent("agent-a\(i).jsonl")}
    func write(_ i:Int,_ finished:Bool?=nil) throws {
        var m:Obj=["agentType":"general-purpose","description":i==3 ? "secret token=sample":"Mock worker \(i)",
                   "model":"claude-opus-5-6","spawnDepth":1,"toolUseId":"do not emit"]
        if let finished=finished {m["finished"]=finished}
        try JSONSerialization.data(withJSONObject:m).write(to:metadata(i),options:.atomic)
    }
    for i in 0...4{
        try write(i,i==4 ? true:nil)
        try Data("unreadable message do not emit".utf8).write(to:log(i))
    }
    let rows=[chat,other]
    let workers=reader.poll(rows,at:now)
    test(workers.count==4 && rows.compactMap(claudeSession).count+workers.count==6,"two live chats with four workers and one finished")
    test(workers.allSatisfy{string($0,"parentId")=="c-"+first && string($0,"project")=="Dashboard"},"match exact session")
    test(workers.allSatisfy{string($0,"model")=="Opus 5.6" && string($0,"source")=="Claude subagent"},"source and model")
    test(!String(describing:workers).contains("do not emit") && !String(describing:workers).contains("secret"),"hide private data")
    let ids=Set(workers.map{string($0,"id")})
    let repeatSample=reader.poll([other,chat,chat],at:now+5)
    test(ids.count==4 && repeatSample.count==4 && Set(repeatSample.map{string($0,"id")})==ids,"unique stable workers")
    test(reader.poll([other],at:now).isEmpty,"no workers from a closed chat")
    test(reader.poll([["sessionId":first,"state":"stopped"]],at:now).isEmpty,"stopped parent")
    test(reader.poll([["sessionId":first,"status":"idle"]],at:now).count==4,"workers can outlive a busy parent turn")
    test(reader.poll([chat],at:now,reviews:["35":["id":"p-35"]]).allSatisfy{string($0,"parentId")=="p-35"},"link to existing review process")
    try write(1,true)
    test(reader.poll(rows,at:now+3).count==3,"finished worker exits despite fresh transcript")
    let batch=reader.scan(rows,at:now+3)
    test(batch.finished.intersection(ids)==["cs-"+first+"-agent-a1"],"only observed finished Claude child reports")
    test(reader.scan([other],at:now+3).finished.isEmpty,"disconnected chat cannot trigger a report")
    try write(2,false)
    try Data("{".utf8).write(to:metadata(0))
    test(reader.poll(rows,at:now+4).count==2,"ignore partial metadata")
    try fm.createSymbolicLink(at:metadata(8),withDestinationURL:metadata(2))
    test(reader.poll(rows,at:now+4).count==2,"skip linked metadata")
    try write(9)
    test(reader.poll(rows,at:now+4).count==3 && reader.poll(rows,at:now+25).count==2,"short startup grace")
    let quiet=reader.poll(rows,at:now+310)
    test(quiet.count==2 && quiet.allSatisfy{string($0,"status")=="quiet"},"mark stale workers quiet")
    test(reader.poll(rows,at:now+1202).isEmpty,"abandoned worker expires")
    try fm.setAttributes([.modificationDate:Date(timeIntervalSince1970:now+1300)],ofItemAtPath:log(2).path)
    test(reader.poll(rows,at:now+1301).count==1,"new tool activity revives a long task")
}
try checkClaudeWorkers()
print(count,"monitor checks passed")
let lisbon = CityClock.parse("+3843-00908")
test(lisbon?.count==2 && abs(lisbon![1]+9.13333333)<0.0001,"zone minutes")
let ny=CityClock.parse("+404251-0740023")
test(ny?.count==2 && abs(ny![1]+74.00638889)<0.0001,"zone seconds")
test(CityClock.parse("bad")==nil,"invalid zone")
test((CityClock.reference(zone:"missing")["coords"] as? [Double])?.count==0,"fallback")
print(count,"total Swift tests passed")
