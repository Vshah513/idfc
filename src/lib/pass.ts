"use client";

import { useSyncExternalStore } from "react";

/** What the visitor has typed so far, shared by the enquiry form and the boarding pass beside it. */
export interface PassState { name: string; company: string; country: string; type: string; sent: boolean }
const empty: PassState = { name: "", company: "", country: "", type: "", sent: false };
let state = empty;
const subs = new Set<() => void>();
export const setPass = (p: Partial<PassState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const resetPass = () => setPass(empty);
export const usePass = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => empty);
