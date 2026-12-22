import Foundation
import SQLite3

// These sources never need chat text, workspace paths, command arguments,
// tool output or network access. Only the local process owner and short
// activity categories leave the process scanner.
enum DesktopProvider:String, CaseIterable {
    case gemini="Gemini", grok="Grok"
}
struct WorkKind:Equatable {
    let label:String,desk:String
    var priority:Int { desk=="Testing" ? 5 : desk=="Data" ? 4 : desk=="Ops" ? 3 : desk=="Research" ? 2 : 1 }
    static func classify(_ command:String) -> WorkKind? {
        switch command {
        case "pytest","py.test","vitest","jest","xctest","swift-testing","ctest","go.test","playwright":
            return WorkKind(label:"Running tests",desk:"Testing")
        case "psql","sqlite3","pg_dump","duckdb","alembic","mysql":
            return WorkKind(label:"Database task",desk:"Data")
        case "docker","podman","kubectl","rsync","terraform","helm":
            return WorkKind(label:"Operations task",desk:"Ops")
        case "rg","grep","egrep","fgrep","ag","find","fd","awk","sed","cat","ls","head","tail","wc","jq","diff":
            return WorkKind(label:"Inspecting files",desk:"Research")
        case "git","gh","svn":return WorkKind(label:"Repository task",desk:"Code")
        case "make","ninja","cmake","gcc","clang","clang++","swiftc","xcodebuild","cargo","rustc","gradle","mvn","tsc","esbuild":
            return WorkKind(label:"Build tool",desk:"Code")
        case "sleep","gtimeout","timeout","env","tee","sort","tar","unzip","zip","cp","mv","curl","wget":
            return WorkKind(label:"Local command",desk:"Code")
        case "swift","go","ruby","java","node","bun","deno","npm","npx","pnpm","yarn","pip","pip3","uv","uvx","python","python3","perl","php","rscript":
            return WorkKind(label:"Running a tool",desk:"Code")
        default:
            if command.hasPrefix("python3."),Int(command.dropFirst(8)) != nil {return WorkKind(label:"Running a tool",desk:"Code")}
            return nil
        }
    }
}

struct ToolObservation {
    let host:String
    var kind:WorkKind
    var branches:Set<String>
}
struct ProcessTable {
    var items:[String:ProcInfo]=[:]
    var ages:[String:Int]=[:]
    var readable=false
    init(){}
    init(_ data:Data?,uid:UInt32=getuid()){
        guard let data=data else{return}
        for row in String(decoding:data,as:UTF8.self).split(separator:"\n"){
            let fields=row.split(maxSplits:5,omittingEmptySubsequences:true,whereSeparator:{$0.isWhitespace})
            guard fields.count==6,UInt32(fields[2])==uid,!fields[4].contains("Z"),let pid=Int(fields[0]),pid>0 else{continue}
            let name=String(fields[5]).trimmingCharacters(in:.whitespacesAndNewlines)
            let exe=String(name.split(separator:"/").last ?? "").lowercased().trimmingCharacters(in:CharacterSet(charactersIn:"()"))
            let id=String(pid)
            items[id]=ProcInfo(pid:id,parent:String(fields[1]),exe:exe)
            ages[id]=Self.elapsed(String(fields[3]))
        }
        readable = !items.isEmpty
    }
    static func elapsed(_ s:String)->Int?{
        let parts=s.split(separator:"-")
        guard let last=parts.last, parts.count<=2 else{return nil}
        let clock=last.split(separator:":").compactMap{Int($0)}
        guard clock.count==2 || clock.count==3 else{return nil}
        return (parts.count==2 ? (Int(parts[0]) ?? 0)*86400:0)+clock.reduce(0){$0*60+$1}
    }
    func roots(_ vendor:DesktopProvider)->Set<String>{
        let name=vendor == .gemini ? "agy":"grok-agents"
        return Set(items.values.filter{$0.exe==name}.map{$0.pid})
    }
    func jobs(_ vendor:DesktopProvider)->[ToolObservation] {
        let hosts=roots(vendor)
        if hosts.isEmpty{return []}
        var grouped=[String:ToolObservation]()
        for proc in items.values {
            guard let kind=WorkKind.classify(proc.exe) else{continue}
            // A persistent runtime or file watcher can be unrelated to a turn.
            if (ages[proc.pid] ?? 0)>1200 && (kind.label=="Running a tool" || ["tail","tee","env"].contains(proc.exe)){continue}
            var child=proc
            for _ in 0..<14 {
                if hosts.contains(child.parent) {
                    var job=grouped[child.parent] ?? ToolObservation(host:child.parent,kind:kind,branches:[])
                    job.branches.insert(child.pid)
                    if kind.priority>job.kind.priority || (kind.priority==job.kind.priority && kind.label<job.kind.label){job.kind=kind}
                    grouped[job.host]=job
                    break
                }
                guard let up=items[child.parent],up.pid != child.pid else{break}
                // Do not attribute work past another agent, MCP server, editor
                // helper or language server, even if it is in the host tree.
                if ["codex","claude","agy","grok-agents","gemini","grok bot"].contains(up.exe)
                    || ["mcp","language_server","language-server","helper","watchman","crashpad","file-watcher"].contains(where:{up.exe.contains($0)}) {break}
                child=up
            }
        }
        return grouped.values.sorted{$0.host<$1.host}
    }
}

struct GeminiState {
    let key:String,status:String,modified:Double
    var active:Bool {status=="RUNNING"}
    var waiting:Bool {["WAITING_FOR_USER","WAITING_FOR_INPUT","WAITING_FOR_APPROVAL","WAITING_FOR_USER_INPUT"].contains(status)}
    var known:Bool {active||waiting||status=="IDLE"||status=="COMPLETED"||status=="CANCELED"||status=="CANCELLED"||status=="FAILED"}
}

enum GeminiStatusReader {
    private static let fm=FileManager.default
    private static let parsers:[ISO8601DateFormatter]=[true,false].map{fraction in
        let f=ISO8601DateFormatter()
        f.formatOptions=fraction ? [.withInternetDateTime,.withFractionalSeconds]:[.withInternetDateTime]
        return f
    }
    static func instant(_ timestamp:String)->Double? {
        let text=timestamp.replacingOccurrences(of:" ",with:"T")
        for parser in parsers {if let date=parser.date(from:text){return date.timeIntervalSince1970}}
        return nil
    }
    static func read(_ url:URL)->[GeminiState]?{
        let keys: Set<URLResourceKey> = [.isRegularFileKey, .isSymbolicLinkKey]
        guard let attributes = try? url.resourceValues(forKeys: keys),
              attributes.isRegularFile == true, attributes.isSymbolicLink == false else { return nil }
        let wal=url.path+"-wal",shm=url.path+"-shm"
        let activeWAL=fm.fileExists(atPath:wal)
        // Do not create a database, journal or missing shared-memory sidecar.
        if activeWAL && !fm.fileExists(atPath:shm){return nil}
        if fm.fileExists(atPath:url.path+"-journal"){return nil}
        let uri=url.absoluteString+(activeWAL ? "?mode=ro":"?mode=ro&immutable=1")
        var handle:OpaquePointer?
        let rc=sqlite3_open_v2(uri,&handle,SQLITE_OPEN_READONLY|SQLITE_OPEN_URI|SQLITE_OPEN_NOFOLLOW,nil)
        defer {sqlite3_close(handle)}
        guard rc==SQLITE_OK,sqlite3_db_readonly(handle,"main")==1 else{return nil}
        sqlite3_busy_timeout(handle,40)
        guard sqlite3_exec(handle,"PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;",nil,nil,nil)==SQLITE_OK else{return nil}
        // Select no titles, messages, file paths or text-search fields.
        let query="SELECT conversation_id, status, last_modified_time FROM conversation_summaries WHERE status IS NULL OR status <> 'CASCADE_RUN_STATUS_IDLE' LIMIT 1000"
        var stmt:OpaquePointer?
        defer{sqlite3_finalize(stmt)}
        guard sqlite3_prepare_v2(handle,query,-1,&stmt,nil)==SQLITE_OK else{return nil}
        var result=[GeminiState]()
        while true {
            let code=sqlite3_step(stmt)
            if code==SQLITE_DONE {break}
            guard code==SQLITE_ROW else{return nil}
            func value(_ i:Int32)->String{
                guard sqlite3_column_bytes(stmt,i)<=200,let ptr=sqlite3_column_text(stmt,i) else{return ""}
                return String(cString:ptr)
            }
            let key=value(0),text=value(1),prefix="CASCADE_RUN_STATUS_"
            guard !key.isEmpty else{continue}
            let status=text.hasPrefix(prefix) ? String(text.dropFirst(prefix.count)):"UNKNOWN"
            result.append(GeminiState(key:key,status:status,modified:instant(value(2)) ?? 0))
        }
        if activeWAL != fm.fileExists(atPath:wal) || fm.fileExists(atPath:url.path+"-journal"){return nil}
        return result
    }
}
struct GrokPulse: Decodable {
    let pid:Int,turnRunningSessions:Int,savedAtMs:Double
    func isFresh(_ now:Double,roots:Set<String>,exitAt:Double=0)->Bool{
        let stamp=savedAtMs/1000
        return roots.contains(String(pid)) && turnRunningSessions>=0 && turnRunningSessions<=10000 &&
            stamp>exitAt && (-2...85).contains(now-stamp)
    }
    static func read(_ directory:URL)->GrokPulse?{
        let file=directory.appendingPathComponent("last-memory.json")
        guard let keys=try? file.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey]),keys.isRegularFile==true,
              keys.isSymbolicLink==false,(keys.fileSize ?? Int.max)<65536,
              let data=try? Data(contentsOf:file) else{return nil}
        return try? JSONDecoder().decode(GrokPulse.self,from:data)
    }
}

struct LocalSample {
    var agents:[Obj]=[]
    var gemini:Obj=[:],grok:Obj=[:]
}
final class LocalActivity {
    private let geminiFile:URL, grokRoot:URL
    private var aliases=[String:String]()
    private var lastGeminiID:String?
    private var unassignedGemini=false
    private var previousState:[GeminiState]?
    private var lastGood=0.0
    private var grokIDs=[String:String]()
    init(home:URL=FileManager.default.homeDirectoryForCurrentUser){
        geminiFile=home.appendingPathComponent(".gemini/antigravity/conversation_summaries.db")
        grokRoot=home.appendingPathComponent(".grok/agent-host-daemon",isDirectory:true)
    }
    private func recentGrokUpdate()->Double{
        let directory=grokRoot.appendingPathComponent("sessions",isDirectory:true)
        let contents=(try? FileManager.default.contentsOfDirectory(at:directory,includingPropertiesForKeys:[.isDirectoryKey,.isSymbolicLinkKey],options:[.skipsHiddenFiles])) ?? []
        var stamp=0.0
        for path in contents {
            guard let attrs=try? path.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey]),attrs.isDirectory==true,attrs.isSymbolicLink != true else {continue}
            // Stat only. A changed file may mean the start OR the end of a turn.
            let file=path.appendingPathComponent("meta.json")
            guard let meta=try? file.resourceValues(forKeys:[.contentModificationDateKey,.isSymbolicLinkKey]),meta.isSymbolicLink==false else{continue}
            stamp=max(stamp,meta.contentModificationDate?.timeIntervalSince1970 ?? 0)
        }
        return stamp
    }
    func poll(_ table:ProcessTable,at now:Double)->LocalSample{
        let lifecycle=grokRoot.appendingPathComponent("lifecycle")
        let gem=table.roots(.gemini).isEmpty ? nil:GeminiStatusReader.read(geminiFile)
        let hasGrok = !table.roots(.grok).isEmpty
        let pulse=hasGrok ? GrokPulse.read(lifecycle):nil
        let ended=(try? lifecycle.appendingPathComponent("last-exit.json").resourceValues(forKeys:[.contentModificationDateKey]))?.contentModificationDate?.timeIntervalSince1970 ?? 0
        return combine(table,at:now,gem:gem,pulse:pulse,exitAt:ended,updated:hasGrok ? recentGrokUpdate():0)
    }
    private func agent(_ vendor:DesktopProvider,id:String,job:ToolObservation?,status:String="working",source:String) -> Obj {
        let action=job?.kind.label ?? (status=="waiting" ? "Needs input":status=="quiet" ? "No recent signal":"Agent working")
        return ["vendor":vendor.rawValue,"id":id,"source":source,"status":status,"action":action,
                "toolDesk":job?.kind.desk ?? "","branches":job?.branches.count ?? 0,
                "name":"","task":"","project":"","model":"","effort":""]
    }
    func combine(_ table:ProcessTable,at now:Double,gem:[GeminiState]?,pulse:GrokPulse?,
                 exitAt:Double=0,updated:Double=0)->LocalSample{
        var sample=LocalSample()
        let gemRoots=table.roots(.gemini),grokRoots=table.roots(.grok)
        let gemJobs=table.jobs(.gemini),grokJobs=table.jobs(.grok)
        let gemTools=gemJobs.reduce(0){$0+$1.branches.count}
        var gemSignal:Obj=["tools":gemTools]
        if !table.readable || gemRoots.isEmpty{
            gemSignal["state"]=table.readable ? "closed":"offline"
            aliases.removeAll();lastGeminiID=nil;previousState=nil;unassignedGemini=false
        }else{
            // A transient lock or journal transition should not send someone
            // home and back. Never hold an old result after an explicit IDLE.
            if let rows=gem {previousState=rows;lastGood=now}
            let rows=gem ?? ((0...7).contains(now-lastGood) ? previousState:nil) ?? []
            let valid=rows.filter{($0.active || $0.waiting) && (-5...1200).contains(now-$0.modified)}
                .sorted{$0.modified==$1.modified ? $0.key<$1.key:$0.modified>$1.modified}
            let uncertain=rows.contains{!$0.known || (($0.active || $0.waiting) && !(-5...1200).contains(now-$0.modified))}
            let topJob=gemJobs.max{$0.kind.priority<$1.kind.priority}
            var keep=[String:String]()
            for row in valid {
                let attach=valid.count==1 ? topJob:nil
                let token=aliases[row.key] ?? ((valid.count==1 && unassignedGemini) ? lastGeminiID:nil) ?? "gemini-"+UUID().uuidString
                keep[row.key]=token
                let status=row.waiting ? "waiting" : (attach==nil && now-row.modified>300 ? "quiet":"working")
                let desc=attach==nil ? "Gemini Antigravity":"Antigravity + local tool"
                sample.agents.append(agent(.gemini,id:token,job:row.waiting ? nil:attach,status:status,source:desc))
            }
            // Antigravity can mark a turn idle while a child process continues.
            // Reuse the same desk when a single session goes quiet mid-command.
            if valid.isEmpty,let job=topJob {
                let token=lastGeminiID ?? "gemini-"+UUID().uuidString
                sample.agents.append(agent(.gemini,id:token,job:job,source:"Antigravity local tool"))
                lastGeminiID=token;unassignedGemini=true
            }else{
                lastGeminiID=sample.agents.count==1 ? sample.agents[0]["id"] as? String:nil
                unassignedGemini=false
            }
            aliases=keep
            gemSignal["state"]=gem==nil ? "toolsOnly":uncertain ? "uncertain":"connected"
            gemSignal["sessions"]=valid.count
        }
        sample.gemini=gemSignal

        // Grok's heartbeat lagged by over a minute in both directions. It can
        // flag possible activity in the roster, but can never occupy a desk.
        var grokSignal:Obj=["tools":grokJobs.reduce(0){$0+$1.branches.count}]
        if !table.readable || grokRoots.isEmpty{
            grokSignal["state"]=table.readable ? "closed":"offline"
        }else{
            if let pulse=pulse, pulse.isFresh(now,roots:grokRoots,exitAt:exitAt){
                grokSignal["state"]=pulse.turnRunningSessions>0 && grokJobs.isEmpty ? "delayed":"connected"
                grokSignal["reported"]=pulse.turnRunningSessions
                grokSignal["sampledAt"]=pulse.savedAtMs/1000
            }else{grokSignal["state"]="toolsOnly"}
            if (0...20).contains(now-updated) && updated>exitAt{grokSignal["recent"]=true}
        }
        var keepGrok=[String:String]()
        for job in grokJobs {
            let key=grokIDs[job.host] ?? "grok-"+UUID().uuidString
            keepGrok[job.host]=key
            sample.agents.append(agent(.grok,id:key,job:job,source:"Grok local tools"))
        }
        grokIDs=keepGrok;sample.grok=grokSignal
        return sample
    }
}
