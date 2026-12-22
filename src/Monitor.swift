import Foundation

typealias Obj = [String:Any]
private let fm = FileManager.default
private let home = fm.homeDirectoryForCurrentUser
private let codexHome = home.appendingPathComponent(".codex")
private func json(_ data:Data) -> Obj? { (try? JSONSerialization.jsonObject(with:data)) as? Obj }
private func str(_ o:Obj,_ key:String) -> String { o[key] as? String ?? "" }
private func directory(_ url:URL) -> [URL] {
    (try? fm.contentsOfDirectory(at:url,includingPropertiesForKeys:[.contentModificationDateKey,.fileSizeKey,.isSymbolicLinkKey],options:[.skipsHiddenFiles])) ?? []
}
private func isSafe(_ url:URL) -> Bool { (try? url.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink) == false }

// Local status commands only. No shell, flags constructed by the app, no output logging.
private func run(_ exe:String, _ args:[String], timeout:Double=4) -> Data? {
    let p=Process(), out=Pipe()
    p.executableURL=URL(fileURLWithPath:exe)
    p.arguments=args
    p.standardInput=FileHandle.nullDevice
    p.standardOutput=out
    p.standardError=FileHandle.nullDevice
    p.currentDirectoryURL=home
    do { try p.run() } catch { return nil }
    let deadline=DispatchWorkItem { if p.isRunning { p.terminate() } }
    DispatchQueue.global().asyncAfter(deadline:.now()+timeout,execute:deadline)
    let data=out.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    deadline.cancel()
    return p.terminationStatus==0 ? data : nil
}
private func project(_ cwd:String) -> String {
    if cwd.lowercased().contains("dashboard") {return "Dashboard"}
    if cwd.lowercased().contains("gabriel-inc") {return "Gabriel Inc."}
    return ""
}
private func cleanTitle(_ s:String) -> String {
    let t=s.trimmingCharacters(in:.whitespacesAndNewlines)
    if t.count>96 || t.contains("\n") || t.range(of:#"(@|://|/Users/|\b[\w-]{25,}\b|\d{7}|password|secret|token=|api.key=)"#,options:[.regularExpression,.caseInsensitive]) != nil {return ""}
    return t
}
private func modelLabel(_ s:String) -> String {
    let known=["gpt-6.3-astra":"Astra 6.3","claude-opus-5-5":"Opus 5.5","claude-opus-5-6":"Opus 5.6","claude-sonnet-5-5":"Sonnet 5.5"]
    if let k=known[s] {return k}
    return s.range(of:#"^(gpt-|claude-|o[134]|opus|sonnet|haiku)[a-zA-Z0-9._-]{0,32}$"#,options:.regularExpression) != nil ? s : ""
}
private func effortLabel(_ e:String) -> String {
    ["low":"Low","medium":"Medium","high":"High","xhigh":"Extra high","max":"Max","minimal":"Minimal"][e] ?? ""
}
private func workVerb(_ cmd:String) -> String {
    // Match categories in memory only. Do not retain or show commands, prompts, diffs or tool output.
    let words=String(cmd.prefix(190)).lowercased()
    if words.contains("ai-review.py") && words.contains("--send") {return "Requested review"}
    if words.contains("pytest") || words.contains("npm test") || words.contains("xcodebuild test") || words.contains("swift test") {return "Ran tests"}
    if words.contains("git diff") {return "Checked changes"}
    if words.contains("git status") || words.contains("git log") {return "Checked Git"}
    if words.contains("apply_patch") || words.contains("cat >") {return "Edited files"}
    if words.contains("swiftc ") || words.contains("build.sh") || words.contains("npm run build") {return "Ran a build"}
    if words.contains("ruff ") || words.contains("mypy ") {return "Checked code"}
    if words.contains("gh pr ") {return "Checked a PR"}
    if words.contains("rg ") || words.contains("ls ") || words.contains("cat ") || words.contains("sed ") {return "Inspected files"}
    return "Ran a command"
}
private func toolVerb(_ tool:String) -> String {
    let tool=tool.lowercased()
    if tool.contains("github") {return "Checked GitHub"}
    if tool.contains("search") || tool.contains("web.run") {return "Looked up sources"}
    if tool.contains("patch") || tool.contains("write_file") {return "Edited files"}
    if tool.contains("image") {return "Checked visuals"}
    if tool.contains("browser") || tool.contains("cua_") {return "Checked the UI"}
    if tool.contains("read") || tool.contains("view") {return "Read context"}
    return "Used a tool"
}

final class Turn {
    let id:String
    var offset:UInt64=0, active=false, hidden=false, child=false, completed=false
    var parentID:String?
    var began:Double=0, last:Double=0, verb="", model="", effort="", repo="",turn=""
    init(_ id:String){self.id=id}
    func ingest(_ data:Data, now:Double) {
        let header=String(decoding:data.prefix(350),as:UTF8.self)
        guard header.contains(#""type":"event_msg""#) || header.contains(#""type":"turn_context""#) || header.contains(#""type":"session_meta""#) else{return}
        if header.contains(#""type":"session_meta""#) {
            let prefix=String(decoding:data.prefix(8192),as:UTF8.self)
            hidden=prefix.contains(#""subagent":{"other":"guardian"#) || prefix.contains(#""subagent":"review_guardian"#)
            child=prefix.contains(#""source":{"subagent":"#)
            if child,!hidden,let payload=json(data)?["payload"] as? Obj {
                let source=payload["source"] as? Obj
                let sub=source?["subagent"] as? Obj
                let spawn=sub?["thread_spawn"] as? Obj
                if let parent=(spawn?["parent_thread_id"] ?? payload["parent_thread_id"]) as? String,
                   UUID(uuidString:parent) != nil,parent != id {
                    parentID="x-"+parent
                }
            }
            return
        }
        if hidden {return}
        if header.contains(#""type":"turn_context""#) {
            if let p=json(data)?["payload"] as? Obj {
                model=modelLabel(str(p,"model")); effort=effortLabel(str(p,"effort"));repo=project(str(p,"cwd"))
            }
            return
        }
        if header.contains(#""type":"task_complete""#) || header.contains(#""type":"turn_aborted""#) || header.contains(#""type":"task_aborted""#) {
            completed=child && active && header.contains(#""type":"task_complete""#)
            active=false;return
        }
        guard header.contains(#""type":"task_started""#) || header.contains(#""type":"item_completed""#) || header.contains(#""type":"exec_command_end""#) else{return}
        if header.contains(#""type":"item_completed""#) &&
            !["CommandExecution","McpToolCall","FileChange","WebSearch","Extension","ImageView","AgentMessage","CollabAgentToolCall"].contains(where:{header.contains("\"type\":\""+$0+"\"")}) {return}
        if data.count>2_000_000 {return}
        guard let r=json(data), let p=r["payload"] as? Obj else{return}
        let ts=iso.date(from:str(r,"timestamp"))?.timeIntervalSince1970 ?? now
        switch str(p,"type") {
        case "task_started":
            completed=false
            active=true;turn=str(p,"turn_id"); began=(p["started_at"] as? NSNumber)?.doubleValue ?? ts
            last=ts;verb="Started work";model="";effort=""
        case "exec_command_end": verb="Ran a command";last=ts
        case "item_completed":
            guard active,let item=p["item"] as? Obj else{return}
            switch str(item,"type") {
            case "CommandExecution":
                let c=item["command"] as? [String]
                verb=workVerb(c?.joined(separator:" ") ?? str(item,"command"))
            case "McpToolCall": verb=toolVerb(str(item,"server")+" "+str(item,"tool"))
            case "FileChange": verb="Edited files"
            case "WebSearch": verb="Searched the web"
            case "ImageView": verb="Checked visuals"
            case "CollabAgentToolCall": verb="Coordinated work"
            case "AgentMessage": verb="Sent an update"
            case "Extension": verb=toolVerb(str(item,"kind"))
            default: return
            }
            last=ts
        default: break
        }
    }
    func update(_ file:URL, now:Double) {
        guard let h=try? FileHandle(forReadingFrom:file) else{return}
        defer {try? h.close()}
        do {
            try h.seek(toOffset:offset)
            var pending=Data()
            while let block=try h.read(upToCount:262144), !block.isEmpty {
                pending.append(block)
                var start=pending.startIndex
                while let end=pending[start...].firstIndex(of:10) {
                    ingest(pending[start..<end],now:now)
                    offset += UInt64(end-start+1); start=end+1
                }
                pending.removeSubrange(pending.startIndex..<start)
                if pending.count>32_000_000 { break }
            }
        } catch {return}
    }
    func agent(_ title:String,modified:Double,now:Double) -> Obj? {
        guard active && !hidden && now-modified < 1200 else{return nil}
        var result:Obj=["id":"x-"+id,"vendor":"Codex","name":cleanTitle(title),"project":repo,
                "source":child ? "Codex subagent" : "Codex session","status":now-modified>300 ? "quiet" : "working",
                "action":now-last>95 ? "Turn in progress" : verb,"model":model,"effort":effort,
                "since":began,"last":last,"task":""]
        if let parentID {result["parentId"]=parentID}
        return result
    }
}
private let iso:ISO8601DateFormatter = {
    let d=ISO8601DateFormatter(); d.formatOptions=[.withInternetDateTime,.withFractionalSeconds];return d
}()
final class CodexFeed {
    var tracked:[String:Turn]=[:], titles:[String:String]=[:],folders:[URL]=[]
    var lastScan:Double=0, lastIndex:Double=0
    var ready=false
    func poll(_ now:Double) -> [Obj] {
        let root=codexHome.appendingPathComponent("sessions")
        let idx=codexHome.appendingPathComponent("session_index.jsonl")
        let modified=(try? idx.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate?.timeIntervalSince1970) ?? 0
        if modified != lastIndex, isSafe(idx),let data=try? Data(contentsOf:idx) {
            titles.removeAll()
            for line in data.split(separator:10) {
                if let row=json(line) {titles[str(row,"id")]=cleanTitle(str(row,"thread_name"))}
            }
            lastIndex=modified
        }
        if now-lastScan>35 {
            folders=[]
            ready=fm.isReadableFile(atPath:root.path)
            for y in directory(root) where isSafe(y) && Int(y.lastPathComponent) != nil {
                for m in directory(y) where isSafe(m) && Int(m.lastPathComponent) != nil {
                    folders += directory(m).filter { isSafe($0) && Int($0.lastPathComponent) != nil }
                }
            }
            lastScan=now
        }
        var keep:[String:Turn]=[:], agents:[Obj]=[]
        for day in folders {
            for file in directory(day) where file.lastPathComponent.hasPrefix("rollout-") && file.pathExtension=="jsonl" {
                guard let attr=try? file.resourceValues(forKeys:[.contentModificationDateKey,.fileSizeKey,.isSymbolicLinkKey]),
                      attr.isSymbolicLink==false, let time=attr.contentModificationDate?.timeIntervalSince1970,now-time<1200 else{continue}
                let id=String(file.deletingPathExtension().lastPathComponent.suffix(36))
                guard UUID(uuidString:id) != nil else{continue}
                var t=tracked[id] ?? Turn(id)
                let size=UInt64(attr.fileSize ?? 0)
                if size<t.offset {t=Turn(id)}
                if size != t.offset {t.update(file,now:now)}
                keep[id]=t
                if let agent=t.agent(titles[id] ?? "",modified:time,now:now) {agents.append(agent)}
            }
        }
        tracked=keep
        return agents
    }
}
struct ProcInfo {
    let pid:String,parent:String,exe:String
    var line=""
    var words:[String] {line.split(whereSeparator:{$0.isWhitespace}).map(String.init)}
    func option(_ flag:String) -> String {
        let w=words
        if let n=w.firstIndex(of:flag),n+1<w.count {return w[n+1]}
        if let s=w.first(where:{$0.hasPrefix(flag+"=")}) {return String(s.dropFirst(flag.count+1))}
        return ""
    }
    var isReview:Bool {
        exe.hasPrefix("python") && words.contains(where:{$0.hasSuffix("/ai-review.py") || $0=="ai-review.py"}) && !option("--send").isEmpty
    }
    var headless:Bool {
        if exe=="claude" {return words.contains("-p") || words.contains("--print")}
        return exe=="codex" && words.contains("exec") && words.contains("--ephemeral")
    }
    func agent(parent runner:ProcInfo?) -> Obj {
        let vendor=exe=="codex" ? "Codex" : "Claude"
        let task=runner?.option("--task") ?? ""
        let review=runner != nil
        var effort=option("--effort")
        if let part=words.first(where:{$0.hasPrefix("model_reasoning_effort=")}) {effort=String(part.dropFirst("model_reasoning_effort=".count)).replacingOccurrences(of:"\"",with:"")}
        let key=task.range(of:"^[a-z_]{1,60}$",options:.regularExpression) != nil ? task : ""
        return ["id":"p-"+pid,"vendor":vendor,"status":"working","action":review ? "Reviewing diff" : "Running CLI task",
                "name":"","source":review ? "Local review" : vendor+" CLI","task":key,"project":"",
                "model":modelLabel(option("--model")),"effort":effortLabel(effort)]
    }
}
private func reviewAgents(_ table:ProcessTable) -> ([String:Obj],Bool) {
    guard table.readable else{return ([:],false)}
    var processes=table.items.filter{["claude","codex"].contains($0.value.exe)||$0.value.exe.hasPrefix("python")}
    // Read arguments only for review-capable clients and their Python parents.
    var selected=Set(processes.values.filter{["claude","codex"].contains($0.exe)}.map{$0.pid})
    for id in Array(selected) {if let parent=processes[id]?.parent,processes[parent] != nil {selected.insert(parent)}}
    if selected.isEmpty {return ([:],true)}
    guard let details=run("/bin/ps",["-ww","-p",selected.joined(separator:","),"-o","pid=,args="]) else{return ([:],false)}
    for line in String(decoding:details,as:UTF8.self).split(separator:"\n") {
        let s=line.split(maxSplits:1,whereSeparator:{$0.isWhitespace})
        if s.count==2 {processes[String(s[0])]?.line=String(s[1])}
    }
    var result:[String:Obj]=[:]
    for proc in processes.values where proc.headless {
        let parent=processes[proc.parent]
        result[proc.pid]=proc.agent(parent:parent?.isReview==true ? parent:nil)
    }
    return (result,true)
}
func claudeSession(_ r:Obj) -> Obj? {
    let live=str(r,"status"),state=str(r,"state")
    if ["failed","stopped","done"].contains(state) {return nil}
    let waiting=live=="waiting" || state=="blocked"
    guard waiting || live=="busy" || state=="working" else{return nil}
    let uid=[str(r,"sessionId"),str(r,"id"),(r["pid"] as? NSNumber)?.stringValue ?? ""].first(where:{!$0.isEmpty}) ?? ""
    guard !uid.isEmpty else{return nil}
    let action=waiting ? (str(r,"waitingFor")=="permission prompt" ? "Needs approval":"Needs input"):"Working on task"
    return ["id":"c-"+uid,"vendor":"Claude","status":waiting ? "waiting":"working","action":action,
            "source":str(r,"kind")=="background" ? "Claude background":"Claude Code","project":project(str(r,"cwd")),
            "task":"","name":cleanTitle(str(r,"name")),"model":"","effort":""]
}

// The CLI lists live chat processes. Claude Desktop's in-process workers
// have separate sidecars under the chat UUID, even when the chat is idle.
struct ClaudeWorkers {
    let root:URL
    init(homeDirectory:URL=FileManager.default.homeDirectoryForCurrentUser) {
        root=homeDirectory.appendingPathComponent(".claude/projects",isDirectory:true)
    }
    private struct Metadata:Decodable {
        let finished:Bool?
        let description:String?
        let model:String?
        let agentType:String?
        let spawnDepth:Int?
    }
    private func folder(_ url:URL)->Bool {
        guard let a=try? url.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey]) else{return false}
        return a.isDirectory==true && a.isSymbolicLink==false
    }
    private func file(_ url:URL)->(size:Int,modified:Double)? {
        guard let a=try? url.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.contentModificationDateKey,.fileSizeKey]),
              a.isRegularFile==true,a.isSymbolicLink==false,let size=a.fileSize,let t=a.contentModificationDate else{return nil}
        return (size,t.timeIntervalSince1970)
    }
    func poll(_ rows:[Obj],at now:Double,reviews:[String:Obj]=[:])->[Obj] {
        scan(rows,at:now,reviews:reviews).agents
    }
    func scan(_ rows:[Obj],at now:Double,reviews:[String:Obj]=[:])->(agents:[Obj],finished:Set<String>) {
        guard !rows.isEmpty,folder(root.deletingLastPathComponent()),folder(root) else{return ([],[])}
        var finished=Set<String>()
        let projects=directory(root).filter(folder)
        var matches=[String:Obj]()
        for row in rows {
            let session=str(row,"sessionId")
            guard UUID(uuidString:session) != nil,session.count==36,
                  !["failed","stopped","done","completed"].contains(str(row,"state")),
                  !["failed","stopped","done","completed"].contains(str(row,"status")) else{continue}
            let pid=(row["pid"] as? NSNumber)?.stringValue ?? ""
            let parent=(reviews[pid]?["id"] as? String) ?? "c-"+session
            for base in projects {
                let chat=base.appendingPathComponent(session,isDirectory:true)
                let workers=chat.appendingPathComponent("subagents",isDirectory:true)
                guard folder(chat),folder(workers) else{continue}
                for url in directory(workers) {
                    let name=url.lastPathComponent
                    guard name.range(of:#"^agent-[a-zA-Z0-9_-]{1,100}\.meta\.json$"#,options:.regularExpression) != nil,
                          let info=file(url),info.size>0,info.size<=65536 else{continue}
                    let stem=String(name.dropLast(".meta.json".count))
                    // Stat the companion log for freshness. Never open its messages.
                    let log=file(workers.appendingPathComponent(stem+".jsonl"))
                    let age=now-(log?.modified ?? info.modified)
                    guard (-5...1200).contains(age),log != nil || age<=20,
                          let data=try? Data(contentsOf:url),
                          let meta=try? JSONDecoder().decode(Metadata.self,from:data),
                          (meta.spawnDepth ?? 1)>0,
                          meta.agentType != nil || meta.description != nil else{continue}
                    let id="cs-"+session+"-"+stem
                    if meta.finished==true {finished.insert(id);continue}
                    matches[id]=["id":id,"vendor":"Claude","source":"Claude subagent","parentId":parent,
                        "status":age>300 ? "quiet":"working","action":age>300 ? "No recent signal":"Subagent",
                        "project":project(str(row,"cwd")),"task":"","name":cleanTitle(meta.description ?? ""),
                        "model":modelLabel(meta.model ?? ""),"effort":""]
                }
            }
        }
        return (Array(matches.values),finished)
    }
}

final class Monitor {
    private let feed=CodexFeed()
    private let local=LocalActivity()
    private let workers=ClaudeWorkers()
    private var starts:[String:Double]=[:]
    private let binary=["/opt/homebrew/bin/claude","/usr/local/bin/claude",home.path+"/.local/bin/claude"].first(where:{fm.isExecutableFile(atPath:$0)})
    func sample() -> Obj {
        let now=Date().timeIntervalSince1970
        var agents=feed.poll(now)
        var finished=Set(feed.tracked.values.filter{$0.completed}.map{"x-"+$0.id})
        let table=ProcessTable(run("/bin/ps",["-ax","-o","pid=,ppid=,uid=,etime=,stat=,comm="]))
        let signals=local.poll(table,at:now)
        agents += signals.agents
        let (extra,ps)=reviewAgents(table)
        agents += extra.values
        var ready=false,idle=0
        if let cli=binary,let data=run(cli,["agents","--json"]),let list=(try? JSONSerialization.jsonObject(with:data)) as? [Obj] {
            ready=true
            let batch=workers.scan(list,at:Date().timeIntervalSince1970,reviews:extra)
            agents += batch.agents
            finished.formUnion(batch.finished)
            for row in list {
                if let p=row["pid"] as? NSNumber,extra[p.stringValue] != nil {continue}
                if let agent=claudeSession(row) {agents.append(agent)}
                else if str(row,"status")=="idle" {idle+=1}
            }
        }
        var keep:[String:Double]=[:]
        for n in agents.indices {
            let key=str(agents[n],"id")
            let since=(agents[n]["since"] as? Double) ?? starts[key] ?? now
            agents[n]["since"]=since;keep[key]=since
        }
        // Only a positively finished worker observed in the previous sample
        // can hand off. Never replay history or infer a finish on signal loss.
        let reports=finished.filter{starts[$0] != nil && keep[$0] == nil}.sorted()
        starts=keep
        return ["agents":agents.sorted{str($0,"id")<str($1,"id")},"finished":reports,"time":now,"local":["gemini":signals.gemini,"grok":signals.grok],"codex":feed.ready,"claude":ready,"reviews":ps,"idle":idle]
    }
}
