export function beijingDateKey(now?: Date): string
export function beijingParts(now?: Date): { y: number; m: number; d: number; dow: number }
export function isBeijingDateKey(s: unknown): boolean
export function dayIndexFromKey(key: string): number
export function dowFromKey(key: string): number
export function dateLabel(key: string): string
export function getMondayKey(key: string): string
export function composeDay(daily: any, key: string): any
export function fallbackDay(daily: any): any
export function getExploreLine(daily: any, id: string): any
export function themeByDow(daily: any, dow: number): any