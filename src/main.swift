import AppKit
import WebKit

final class DragBar:NSView {
    override var mouseDownCanMoveWindow: Bool {true}
    override func mouseDown(with event:NSEvent) {
        if event.clickCount==2 {window?.zoom(nil)}
        else {window?.performDrag(with:event)}
    }
}
final class Office:NSObject,NSApplicationDelegate,WKScriptMessageHandler, WKNavigationDelegate {
    var window:NSWindow!
    var view:WKWebView!
    var timer:Timer?
    var reading=false
    let monitor=Monitor()
    private let weather=LisbonWeather()
    #if TEST
    let check=CommandLine.arguments.contains("--verify")
    #else
    let check=false
    #endif
    let queue=DispatchQueue(label:"office.read-only",qos:.utility)
    func applicationDidFinishLaunching(_ notification:Notification) {
        guard let url=Bundle.main.url(forResource:"index",withExtension:"html",subdirectory:"web") else{exit(1)}
        NSApp.appearance=NSAppearance(named:.darkAqua)
        buildMenu()
        let screen=NSScreen.main?.visibleFrame.size ?? NSSize(width:1360,height:840)
        let w:CGFloat=check ? (CommandLine.arguments.contains("--compact") ? 820:1440) : max(820,min(1440,screen.width-54,(screen.height-174)*768/492).rounded(.down))
        let bounds=NSRect(x:0,y:0,width:w,height:(w*492/768).rounded()+122)
        window=NSWindow(contentRect:bounds,styleMask:[.titled,.resizable,.miniaturizable,.closable,.fullSizeContentView],backing:.buffered,defer:false)
        window.title="Gabriel Inc."
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent=true
        window.isReleasedWhenClosed=false
        window.minSize=NSSize(width:820,height:647)
        window.backgroundColor=NSColor(srgbRed:0.1,green:0.1,blue:0.18,alpha:1)
        window.collectionBehavior = [.fullScreenPrimary]
        let config=WKWebViewConfiguration()
        config.userContentController.add(self,name:"office")
        if check {config.websiteDataStore=WKWebsiteDataStore.nonPersistent()}
        view=WKWebView(frame:bounds,configuration:config)
        view.navigationDelegate=self
        view.autoresizingMask=[.width,.height]
        view.underPageBackgroundColor=window.backgroundColor
        window.contentView?.addSubview(view)
        let drag=DragBar(frame:NSRect(x:78,y:bounds.height-68,width:min(230,w*0.25),height:68))
        drag.autoresizingMask=[.minYMargin]
        window.contentView?.addSubview(drag)
        window.center()
        if check {
            window.setContentSize(bounds.size)
            window.orderBack(nil)
            DispatchQueue.main.asyncAfter(deadline:.now()+20){ fputs("Preview timed out\n",stderr);exit(5) }
        } else {
            window.makeKeyAndOrderFront(nil)
            NSApp.activate()
        }
        if !check {
            NSWorkspace.shared.notificationCenter.addObserver(self,selector:#selector(resumed),name:NSWorkspace.didWakeNotification,object:nil)
        }
        view.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
    }
    @objc func resumed(){weather.refreshIfDue()}
    func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        if let url=navigationAction.request.url,navigationAction.navigationType == .linkActivated,
           ["https://open-meteo.com/","https://creativecommons.org/licenses/by/4.0/"].contains(url.absoluteString){
            NSWorkspace.shared.open(url)
        }
        decisionHandler(navigationAction.request.url?.isFileURL==true ? .allow:.cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame,let command=message.body as? String else{return}
        if check {if command=="ready"{preview()};return}
        if command=="weather-on" || command=="weather-off" {weather.setEnabled(command=="weather-on");return}
        guard command=="ready" else{return}
        weather.start { [weak self] packet in
            self?.view.callAsyncJavaScript("window.receiveWeather(packet)",arguments:["packet":packet],in:nil,in:.page,completionHandler:nil)
        }
        timer?.invalidate()
        sample()
        let t=Timer(timeInterval:3,repeats:true){[weak self] _ in self?.sample()}
        t.tolerance=0.25;RunLoop.main.add(t,forMode:.common);timer=t
    }
    func sample() {
        guard !reading else{return};reading=true
        queue.async { [weak self] in
            guard let self=self else{return}
            let status=self.monitor.sample().merging(["city":CityClock.reference()]) {_,new in new}
            DispatchQueue.main.async {
                self.reading=false
                self.view.callAsyncJavaScript("window.receive(snapshot)",arguments:["snapshot":status],in:nil,in:.page,completionHandler:nil)
            }
        }
    }
    func buildMenu(){
        let bar=NSMenu()
        let menu=NSMenu()
        let app=NSMenuItem()
        app.submenu=menu;bar.addItem(app)
        menu.addItem(withTitle:"About Gabriel Inc.",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        menu.addItem(.separator())
        menu.addItem(withTitle:"Hide Gabriel Inc.",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        menu.addItem(withTitle:"Quit Gabriel Inc.",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let wi=NSMenuItem();bar.addItem(wi)
        let w=NSMenu(title:"Window");wi.submenu=w
        w.addItem(withTitle:"Minimize",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        w.addItem(withTitle:"Zoom",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        w.addItem(withTitle:"Close Window",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        NSApp.windowsMenu=w;NSApp.mainMenu=bar
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func preview(){
        #if TEST
        let root=URL(fileURLWithPath:CommandLine.arguments.last!)
        guard let script=try? String(contentsOf:root.appendingPathComponent("verify.js"),encoding:.utf8),!script.isEmpty else {exit(7)}
        // The UI suite must work on a clean Mac without reading any local agent data.
        let snapshot:Obj=["agents":[],"finished":[],"city":CityClock.reference(),
                          "codex":true,"claude":true,"reviews":true,"idle":0,
                          "local":["gemini":["state":"closed"],"grok":["state":"closed"]]]
        let suffix=CommandLine.arguments.contains("--compact") ? " ;buttons[2].b.click();" : ""
        view.callAsyncJavaScript("window.receive(snapshot); let report = "+script+suffix+";return report",arguments:["snapshot":snapshot],in:nil,in:.page){ result in
            var v:Any?,e:Error?
            switch result {case .success(let value): v=value; case .failure(let err):e=err}
            if let e=e {print(e);exit(4)}
            print("Browser tests",v ?? "no result")
            DispatchQueue.main.asyncAfter(deadline:.now()+0.55){
                self.view.takeSnapshot(with:nil){img,err in
                    guard let d=img?.tiffRepresentation,let bmp=NSBitmapImageRep(data:d),let png=bmp.representation(using:.png,properties:[:]) else{print(err as Any);exit(6)}
                    try! png.write(to:root.appendingPathComponent(suffix.isEmpty ? "screen.png":"compact.png"))
                    print("Rendered",bmp.pixelsWide,bmp.pixelsHigh)
                    exit(0)
                }
            }
        }
        #else
        exit(0)
        #endif
    }
}
let app=NSApplication.shared
let delegate=Office()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
