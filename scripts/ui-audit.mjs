#!/usr/bin/env node
// Checks Crew UI rules that a linter can see. Usage: node scripts/ui-audit.mjs [paths…]
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const RULES = [
  [/\b(?:bg|text|border|fill|stroke|ring|outline|from|to|via|divide|shadow)-\[#[0-9a-fA-F]{3,8}\]/, 'Raw colour: use a colour token.'],
  [/\btext-\[\d+(?:\.\d+)?px\]/, 'Hand-typed size: use a type token (text-caption … text-title-lg).'],
  [/\btext-ink-faint\b/, 'ink-faint fails contrast for words. Use ink-mute, or keep ink-faint for decorative icons only.'],
  [/\btext-(?:\[(?:[0-9]|1[01])px\]|xs|\[0?\.\d+rem\])/, 'Text under 12 px is not allowed.'],
  [/<(?:input|select|textarea)\b[^>]*\bborder-line\b/, 'Controls need the edge colour (3.3:1), not line.'],
]

const files = (p) => (statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => files(join(p, f))) : /\.(tsx?|jsx?)$/.test(p) ? [p] : [])
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['src/ui']
let problems = 0
for (const f of targets.flatMap(files)) {
  if (f.includes('__tests__')) continue
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    for (const [re, msg] of RULES) {
      if (re.test(line)) {
        problems++
        console.log(`${relative(process.cwd(), f)}:${i + 1}  ${msg}`)
      }
    }
  })
}
console.log(problems ? `\n${problems} problem(s).` : 'Crew UI audit: no problems.')
process.exit(problems ? 1 : 0)
