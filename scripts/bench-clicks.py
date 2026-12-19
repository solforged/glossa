"""Run: uv run --with playwright scripts/bench-clicks.py URL
Install Chromium once: uv run --with playwright playwright install chromium --only-shell
"""

import argparse
import hashlib
import json

from playwright.sync_api import sync_playwright

REPLAY = """async () => {
  const words = new Map();
  for (const el of document.querySelectorAll('.text .w[data-a]:not([data-a=""])')) {
    if (!words.has(el.textContent)) words.set(el.textContent, el);
    if (words.size === 20) break;
  }
  if (!words.size) throw new Error('No annotated words on this page');
  const panel = document.querySelector('#word-panel');
  const body = document.querySelector('#wp-body');
  const title = document.querySelector('#wp-title');

  // Dispatch DOM clicks to measure the reader, not pointer movement or scrolling.
  // reader.ts replaces these slots only after dictionary parts and tables are ready.
  function click(el) {
    return new Promise((resolve, reject) => {
      const observer = new MutationObserver(check);
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Word panel did not settle for ${el.textContent}`));
      }, 10000);
      function check() {
        if (panel.hidden || !el.classList.contains('sel') ||
            !body.querySelector('.an .dict') || body.querySelector('.dict-slot, .paradigm-slot')) return;
        const end = performance.now();
        observer.disconnect();
        clearTimeout(timer);
        resolve({ start, end, html: [title.innerHTML, body.innerHTML] });
      }
      observer.observe(body, { childList: true, subtree: true });
      const start = performance.now();
      el.click();
    });
  }
  async function pass() {
    document.querySelector('#wp-close').click();
    const clicks = [];
    for (const el of words.values()) clicks.push(await click(el));
    return clicks;
  }
  const cold = await pass();
  const warm = await pass();
  return { surfaces: [...words.keys()], cold, warm };
}"""


def sizes(entries):
    return {"requests": len(entries), "encodedBodySize": sum(e["encodedBodySize"] for e in entries)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="URL of a served, built work page")
    parser.add_argument("--throttle", action="store_true", help="emulate 80 ms latency and a 5 Mbit/s connection")
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        if args.throttle:
            cdp = page.context.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 80,
                     "downloadThroughput": 625000, "uploadThroughput": 625000})
        page.add_init_script("performance.setResourceTimingBufferSize(10000)")
        response = page.goto(args.url, wait_until="load")
        if not response or not response.ok:
            parser.error(f"could not load work page: {args.url}")
        result = page.evaluate(REPLAY)
        resources = page.evaluate("performance.getEntriesByType('resource').map(e => e.toJSON())")
        browser.close()

    # Attribute resource loads by start time, excluding initial page loads from the replay.
    def between(start, end):
        return [e for e in resources if start <= e["startTime"] < end]

    def js(entries):
        return sizes([e for e in entries if e["name"].split("?", 1)[0].endswith((".js", ".mjs"))])

    output = {"throttled": args.throttle, "surfaces": result["surfaces"],
              "page_load_js": js(between(0, result["cold"][0]["start"]))}
    for label in ("cold", "warm"):
        clicks = result[label]
        first = clicks[0]
        entries = between(first["start"], clicks[-1]["end"])
        content = json.dumps([c["html"] for c in clicks], ensure_ascii=False).encode()
        output[label] = {
            "first_click": {"ms": round(first["end"] - first["start"], 2), **sizes(between(first["start"], first["end"]))},
            "total_click_ms": round(sum(c["end"] - c["start"] for c in clicks), 2),
            **sizes(entries),
            "js": js(entries),
            "panel_sha256": hashlib.sha256(content).hexdigest(),
        }
    print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
