import { fetchPinned } from "../../../scripts/core/fetch";
import { PIN } from "./sources";

/** Michelet carries only its own hand-selected reading glossary, not the shared French Wiktionary extract. */
export const wiktionaryKeys = async (): Promise<Set<string>> => new Set();

if (import.meta.main) void fetchPinned(PIN, process.argv.includes("--force"));
