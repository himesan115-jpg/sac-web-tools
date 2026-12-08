#!/bin/bash
set -euo pipefail
APP="$HOME/Applications/Hanasaku Video Tool.app"
BIN=/opt/homebrew/bin
for f in yt-dlp ffmpeg; do
  if [[ ! -x "$BIN/$f" ]]; then echo "Missing: $BIN/$f (brew install yt-dlp ffmpeg)"; exit 1; fi
done
if ! /usr/bin/xcode-select -p >/dev/null 2>&1; then
  echo 'Command Line Tools are required. Run: xcode-select --install'; exit 1
fi
if [[ -e "$APP" ]]; then
  echo "Already installed: $APP"; echo 'Move the existing app aside before reinstalling.'; exit 1
fi
TMP=$(/usr/bin/mktemp -d)
trap 'rm -rf "$TMP"' EXIT
BUNDLE="$TMP/Hanasaku Video Tool.app"
mkdir -p "$BUNDLE/Contents/MacOS" "$HOME/Applications"
cat > "$TMP/main.swift" <<'SWIFT'
import SwiftUI
import AppKit
import Foundation

final class VideoJob: ObservableObject {
    @Published var url = ""
    @Published var partial = true
    @Published var start = "00:00:00"
    @Published var end = "00:01:00"
    @Published var quality = "1080"
    @Published var filename = ""
    @Published var folder = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Downloads")
    @Published var allowed = false
    @Published var running = false
    @Published var log = ""
    @Published var status = "準備完了"
    @Published var result: URL?
    private var process: Process?
    private var cancelled = false
    private func seconds(_ s: String) -> Int? {
        let p = s.split(separator: ":", omittingEmptySubsequences: false)
        guard p.count == 3, p.allSatisfy({ !$0.isEmpty && $0.allSatisfy { $0.isASCII && $0.isNumber } }),
              let h = Int(p[0]), let m = Int(p[1]), let sec = Int(p[2]), h <= 999, m < 60, sec < 60 else { return nil }
        return h * 3600 + m * 60 + sec
    }
    func chooseFolder() {
        let p = NSOpenPanel(); p.canChooseDirectories = true; p.canChooseFiles = false
        p.allowsMultipleSelection = false; p.directoryURL = folder
        if p.runModal() == .OK, let u = p.url { folder = u }
    }
    func run() {
        guard !running, allowed else { return }
        result = nil; log = ""
        let input = url.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let u = URLComponents(string: input), u.scheme == "https", let host = u.host?.lowercased(),
              ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].contains(host),
              u.user == nil, u.password == nil, u.port == nil else { status = "YouTubeのHTTPS動画URLを入力してください。"; return }
        let parts = u.path.split(separator: "/")
        let id: String?
        if host == "youtu.be" && parts.count == 1 { id = String(parts[0]) }
        else if u.path == "/watch" { id = u.queryItems?.first(where: { $0.name == "v" })?.value }
        else if parts.count == 2 && ["live", "shorts"].contains(String(parts[0])) { id = String(parts[1]) }
        else { id = nil }
        guard let videoID = id, videoID.range(of: "^[A-Za-z0-9_-]{11}$", options: .regularExpression) != nil else { status = "動画単体のURLを入力してください。"; return }
        if partial {
            guard let a = seconds(start), let b = seconds(end), a < b else { status = "時刻は HH:MM:SS 形式。終了は開始より後にしてください。"; return }
        }
        let df = DateFormatter(); df.dateFormat = "yyyyMMdd_HHmmss"
        let raw = filename.trimmingCharacters(in: .whitespacesAndNewlines)
        let name = raw.isEmpty ? "clip_" + df.string(from: Date()) : (raw.lowercased().hasSuffix(".mp4") ? String(raw.dropLast(4)) : raw)
        guard !name.isEmpty, name != ".", name != "..", !name.hasPrefix("."), name.rangeOfCharacter(from: CharacterSet(charactersIn: "/:").union(.controlCharacters)) == nil else { status = "ファイル名を確認してください。"; return }
        let out = folder.appendingPathComponent(name + ".mp4")
        guard !FileManager.default.fileExists(atPath: out.path) else { status = "同名のMP4があります。別の名前を指定してください。"; return }
        let p = Process(); p.executableURL = URL(fileURLWithPath: "/opt/homebrew/bin/yt-dlp")
        var env = ProcessInfo.processInfo.environment; env["PATH"] = "/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"; p.environment = env
        var args = ["--ignore-config", "--no-playlist", "--no-overwrites", "--newline", "--no-colors", "--ffmpeg-location", "/opt/homebrew/bin", "-t", "mp4", "-f", "bv*[height<=\(quality)][vcodec^=avc1]+ba[acodec^=mp4a]/b[height<=\(quality)][vcodec^=avc1][acodec^=mp4a]", "-o", out.path.replacingOccurrences(of: "%", with: "%%")]
        if partial { args += ["--download-sections", "*\(start)-\(end)"] }
        args += ["--", "https://www.youtube.com/watch?v=" + videoID]; p.arguments = args
        let pipe = Pipe(); p.standardOutput = pipe; p.standardError = pipe
        let handle = pipe.fileHandleForReading
        handle.readabilityHandler = { [weak self] h in
            let data = h.availableData
            if data.isEmpty { h.readabilityHandler = nil; return }
            let s = String(decoding: data, as: UTF8.self)
            DispatchQueue.main.async { self?.log = String(((self?.log ?? "") + s).suffix(24000)) }
        }
        p.terminationHandler = { [weak self] proc in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.running = false; self.process = nil
                if self.cancelled { self.status = "中止しました。途中ファイルが残る場合があります。" }
                else if proc.terminationStatus == 0 && FileManager.default.fileExists(atPath: out.path) { self.result = out; self.status = "保存完了" }
                else { self.status = "取得できませんでした。下のログを確認してください。" }
            }
        }
        do { cancelled = false; running = true; status = "取得中…"; process = p; try p.run() }
        catch { handle.readabilityHandler = nil; process = nil; running = false; status = error.localizedDescription }
    }
    func cancel() { guard let p = process, p.isRunning else { return }; cancelled = true; status = "中止処理中…"; p.interrupt() }
}

struct ToolView: View {
    @StateObject private var job = VideoJob()
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack { Image(systemName: "film").font(.system(size: 30)); VStack(alignment: .leading) { Text("Hanasaku 動画素材ツール").font(.title2.bold()); Text("SAC WEB TOOLS  /  macOS").font(.caption).foregroundStyle(.secondary) }; Spacer() }
            VStack(alignment: .leading, spacing: 12) {
                TextField("YouTubeのURL", text: $job.url)
                Toggle("必要な範囲だけ取得（オフで全編）", isOn: $job.partial)
                if job.partial { HStack { TextField("開始 HH:MM:SS", text: $job.start); Text("〜"); TextField("終了 HH:MM:SS", text: $job.end) } }
                HStack { Text("画質上限"); Picker("画質", selection: $job.quality) { Text("1080p").tag("1080"); Text("720p").tag("720"); Text("480p").tag("480") }.labelsHidden().frame(width: 110); Spacer(); Text("MP4 / H.264 + AAC").font(.caption).foregroundStyle(.secondary) }
                TextField("ファイル名（空欄で自動命名）", text: $job.filename)
                HStack { Text(job.folder.path).lineLimit(1).truncationMode(.middle); Spacer(); Button("保存先を選ぶ") { job.chooseFolder() } }
                Toggle("取得・編集が許可された素材です", isOn: $job.allowed)
            }.textFieldStyle(.roundedBorder).disabled(job.running)
            HStack { Button("動画を保存") { job.run() }.buttonStyle(.borderedProminent).disabled(job.running || !job.allowed); if job.running { ProgressView().controlSize(.small); Button("中止") { job.cancel() } }; Spacer(); Text(job.status).font(.caption) }
            if let out = job.result { Button("Finderで保存した動画を表示") { NSWorkspace.shared.activateFileViewerSelecting([out]) } }
            ScrollView { Text(job.log.isEmpty ? "ここに処理状況が表示されます。" : job.log).font(.system(.caption, design: .monospaced)).textSelection(.enabled).frame(maxWidth: .infinity, alignment: .leading) }.frame(minHeight: 100).padding(10).background(.quaternary, in: RoundedRectangle(cornerRadius: 8))
            Text("元動画に対応するH.264/AAC素材がない場合は取得できません。区間の端はキーフレームによりずれることがあります。公開前に権利・利用条件を確認してください。").font(.caption).foregroundStyle(.secondary)
        }.padding(24).frame(minWidth: 600, minHeight: 530)
    }
}
@main struct VideoToolApp: App { var body: some Scene { WindowGroup { ToolView() }.windowResizability(.contentMinSize) } }
SWIFT
cat > "$BUNDLE/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>VideoTool</string>
<key>CFBundleIdentifier</key><string>local.hanasaku.videotool</string>
<key>CFBundleName</key><string>Hanasaku Video Tool</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
/usr/bin/xcrun swiftc -parse-as-library -O -target arm64-apple-macos13.0 "$TMP/main.swift" -o "$BUNDLE/Contents/MacOS/VideoTool"
/usr/bin/codesign --force --sign - "$BUNDLE"
/bin/mv -n "$BUNDLE" "$APP"
/usr/bin/open "$APP"
echo "Installed: $APP"
