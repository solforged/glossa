// What the German readers of UDPipe-tagged prose share (scripts/core/udpipe-reader.ts).
import type { UdpipeLanguage } from "../../../scripts/core/udpipe-reader";
import { pack } from "../index";
import { UDPIPE } from "./udpipe";
import { keepExtract, readWiktionary } from "./wiktionary";

export const GERMAN: UdpipeLanguage = { pack, model: UDPIPE, letters: /[a-zäöüß]/iu, wiktionary: readWiktionary, keepExtract };
