// Apple Vision OCR: for each recognized line prints "L y h x0 x1<TAB>text" and then "W x0 x1<TAB>word" for each
// space-separated word (normalized coordinates, origin bottom-left).
import Foundation
import Vision
import AppKit

for path in CommandLine.arguments.dropFirst() {
  guard let image = NSImage(contentsOfFile: path),
        let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let request = VNRecognizeTextRequest()
  request.recognitionLevel = .accurate
  request.recognitionLanguages = ["es-ES"]
  request.usesLanguageCorrection = false
  let handler = VNImageRequestHandler(cgImage: cg, options: [:])
  try handler.perform([request])
  print("=== \(path)")
  for obs in request.results ?? [] {
    guard let top = obs.topCandidates(1).first else { continue }
    let b = obs.boundingBox
    print(String(format: "L %.4f %.4f %.4f %.4f\t", b.minY, b.height, b.minX, b.maxX) + top.string)
    let s = top.string
    var start = s.startIndex
    while start < s.endIndex {
      while start < s.endIndex && s[start] == " " { start = s.index(after: start) }
      if start >= s.endIndex { break }
      var end = start
      while end < s.endIndex && s[end] != " " { end = s.index(after: end) }
      if let box = try? top.boundingBox(for: start..<end)?.boundingBox {
        print(String(format: "W %.4f %.4f\t", box.minX, box.maxX) + String(s[start..<end]))
      }
      start = end
    }
  }
}
