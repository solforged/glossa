// Stacks line crops into one image: reads "leaf<TAB>y<TAB>h<TAB>label" lines (Vision's normalized y from the bottom)
// from stdin and writes the sheet to the path given as the first argument.
import AppKit
import Foundation

struct Item { let leaf: String; let y: Double; let h: Double; let label: String }
var items: [Item] = []
while let line = readLine() {
  let f = line.components(separatedBy: "\t")
  if f.count >= 4, let y = Double(f[1]), let h = Double(f[2]) { items.append(Item(leaf: f[0], y: y, h: h, label: f[3])) }
}
let width = 1500.0, labelW = 380.0, rowH = 70.0
let size = NSSize(width: width + labelW, height: rowH * Double(items.count))
let out = NSImage(size: size)
out.lockFocus()
NSColor.white.setFill()
NSRect(origin: .zero, size: size).fill()
for (i, item) in items.enumerated() {
  guard let img = NSImage(contentsOfFile: (ProcessInfo.processInfo.environment["CID_WORK"] ?? "/tmp/cid") + "/pages/\(item.leaf).jpg"),
        let rep = img.representations.first else { continue }
  let W = Double(rep.pixelsWide), H = Double(rep.pixelsHigh)
  // Source rect in image points (origin bottom-left), padded.
  let pad = 0.006
  let src = NSRect(x: 0, y: (item.y - pad) * H * img.size.height / H, width: img.size.width, height: (item.h + 2 * pad) * img.size.height)
  _ = W
  let top = size.height - rowH * Double(i + 1)
  let dst = NSRect(x: labelW, y: top, width: width, height: rowH)
  img.draw(in: dst, from: src, operation: .copy, fraction: 1)
  let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: 20), .foregroundColor: NSColor.red]
  NSString(string: "\(i + 1). \(item.label)").draw(in: NSRect(x: 4, y: top + 8, width: labelW - 8, height: rowH - 10), withAttributes: attrs)
  NSColor.gray.setFill()
  NSRect(x: 0, y: top, width: size.width, height: 1).fill()
}
out.unlockFocus()
let tiff = out.tiffRepresentation!
let bmp = NSBitmapImageRep(data: tiff)!
try bmp.representation(using: .jpeg, properties: [.compressionFactor: 0.8])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
