// Apple Vision OCR of page scans: for each image prints "=== <path>" and then "L y h x0 x1<TAB>text" per recognized line
// (normalized coordinates, origin bottom-left), top to bottom. Usage: swift ocr.swift pages/*.jpg > apple.txt
import AppKit
import Foundation
import Vision

for path in CommandLine.arguments.dropFirst() {
  guard let image = NSImage(contentsOfFile: path),
        let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let request = VNRecognizeTextRequest()
  request.recognitionLevel = .accurate
  request.recognitionLanguages = ["de-DE"]
  request.usesLanguageCorrection = false
  try VNImageRequestHandler(cgImage: cg, options: [:]).perform([request])
  print("=== \(path)")
  let lines = (request.results ?? []).compactMap { obs -> (CGRect, String)? in
    guard let top = obs.topCandidates(1).first else { return nil }
    return (obs.boundingBox, top.string)
  }.sorted { $0.0.minY > $1.0.minY }
  for (b, text) in lines {
    print(String(format: "L %.4f %.4f %.4f %.4f\t", b.minY, b.height, b.minX, b.maxX) + text)
  }
}
