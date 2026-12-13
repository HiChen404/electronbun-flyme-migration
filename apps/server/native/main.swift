import AppKit
import WebKit

// One parent process owns this private session. Only the parent can issue
// commands over stdin. The webpage has no filesystem or native message bridge.
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
func reply(_ object: Any) {
    guard let bytes = try? JSONSerialization.data(withJSONObject: ["value": object]) else { exit(2) }
    FileHandle.standardOutput.write(bytes + Data([10]))
}
func foreground() { app.activate(ignoringOtherApps: true) }
func pick() {
    foreground()
    let panel = NSOpenPanel()
    panel.canChooseFiles = false
    panel.canChooseDirectories = true
    panel.canCreateDirectories = true
    panel.allowsMultipleSelection = false
    panel.prompt = "选择保存位置"
    reply(panel.runModal() == .OK ? panel.url?.path ?? "" : "")
}
if CommandLine.arguments.contains("--pick") {
    DispatchQueue.main.async { pick(); exit(0) }
    app.run()
    exit(0)
}
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let web = WKWebView(frame: NSRect(x:0,y:0,width:980,height:720),configuration:config)
let window = NSWindow(contentRect:web.frame,styleMask:[.titled,.closable,.resizable],backing:.buffered,defer:false)
window.contentView = web
window.title = "Flyme 官网登录"
window.isReleasedWhenClosed = false
window.center()
let home = URL(string:"https://photos.flyme.cn/photo/index")!
let source = try String(contentsOf:URL(fileURLWithPath:CommandLine.arguments[1]),encoding:.utf8).trimmingCharacters(in: .whitespacesAndNewlines.union(CharacterSet(charactersIn:";")))
var waiting = false
var silent = false
func ready() {
    guard waiting else { return }
    web.evaluateJavaScript("location.origin==='https://photos.flyme.cn' && performance.getEntriesByType('resource').some(r=>r.name.endsWith('/album/group'))") { result,_ in
        if result as? Bool == true {
            waiting = false
            window.orderOut(nil)
            reply(true)
        } else if !silent && !window.isVisible {
            waiting = false
            reply(false)
        } else {
            DispatchQueue.main.asyncAfter(deadline:.now()+0.5){ ready() }
        }
    }
}
func beginSession(show: Bool) {
    silent = !show
    if show {
        foreground()
        window.makeKeyAndOrderFront(nil)
    } else {
        window.orderOut(nil)
    }
    web.load(URLRequest(url:home))
    waiting = true
    ready()
}
func setCookies(_ list:[[String:Any]], completion:@escaping()->Void) {
    let group = DispatchGroup()
    for item in list {
        guard let name = item["name"] as? String, !name.isEmpty,
              let value = item["value"] as? String,
              let domain = item["domain"] as? String, !domain.isEmpty else { continue }
        var properties:[HTTPCookiePropertyKey:Any] = [
            .domain:domain,
            .path:(item["path"] as? String) ?? "/",
            .name:name,
            .value:value
        ]
        if item["secure"] as? Bool == true {
            properties[.secure] = "TRUE"
        }
        if let expires = item["expires"] as? Double {
            properties[.expires] = Date(timeIntervalSince1970:expires)
        }
        guard let cookie = HTTPCookie(properties:properties) else { continue }
        group.enter()
        config.websiteDataStore.httpCookieStore.setCookie(cookie){group.leave()}
    }
    group.notify(queue:.main, execute:completion)
}
func exportCookies() {
    config.websiteDataStore.httpCookieStore.getAllCookies { cookies in
        let rows:[[String:Any]] = cookies.compactMap { cookie in
            let domain = cookie.domain.lowercased()
            let allowed = domain == "flyme.cn" || domain.hasSuffix(".flyme.cn")
                || domain == "meizu.com" || domain.hasSuffix(".meizu.com")
            guard allowed else { return nil }
            var row:[String:Any] = [
                "domain":cookie.domain,
                "httpOnly":cookie.isHTTPOnly,
                "name":cookie.name,
                "path":cookie.path,
                "secure":cookie.isSecure,
                "value":cookie.value
            ]
            if let expires = cookie.expiresDate {
                row["expires"] = expires.timeIntervalSince1970
            }
            return row
        }
        reply(rows)
    }
}
func handle(_ data:Data) {
    guard let command = try? JSONSerialization.jsonObject(with:data) as? [String:Any] else { exit(2) }
    if let raw = command["login"] as? String {
        var cookies:[[String:Any]] = []
        for pair in raw.split(separator:";") {
            let parts = pair.split(separator:"=",maxSplits:1,omittingEmptySubsequences:false)
            guard parts.count == 2 else { continue }
            let name = String(parts[0]).trimmingCharacters(in:.whitespaces)
            let value = String(parts[1]).trimmingCharacters(in:.whitespaces)
            guard !name.isEmpty else { continue }
            // Set the copied credentials for both the API host and the page
            // host. The official page reads the same session cookie after load.
            for domain in ["api-photos.flyme.cn","photos.flyme.cn"] {
                cookies.append(["domain":domain,"name":name,"path":"/","secure":true,"value":value])
            }
        }
        setCookies(cookies){ beginSession(show:true) }
        return
    }
    if let raw = command["restore"] as? [[String:Any]] {
        setCookies(raw){ beginSession(show:false) }
        return
    }
    if command["session"] != nil {
        exportCookies()
        return
    }
    guard web.url?.host == home.host else {reply(false);return}
    web.callAsyncJavaScript(source+"\nreturn await _queryAlbum(command)", arguments:["command":command],in:nil,in:.page){ result in
        switch result {
        case .success(let value): reply(value)
        case .failure: reply(false)
        }
    }
}
DispatchQueue.global().async {
    while let line = readLine() {
        let data = Data(line.utf8)
        DispatchQueue.main.async { handle(data) }
    }
    exit(0)
}
app.run()
