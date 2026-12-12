#!/usr/bin/env node
/**
 * Import da CSV delle donazioni confermate dal Distretto.
 * CSV con intestazione: ref,amount   (separatore , oppure ;)
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-confermate.mjs confermate.csv
 *
 * Da lanciare sul computer di chi gestisce i dati, MAI nel browser.
 */
import { readFileSync } from 'node:fs'
import { confirmDonation } from '../api/confirm-donation.js'

const file = process.argv[2]
if (!file) {
  console.error('Uso: node scripts/import-confermate.mjs <file.csv>')
  process.exit(1)
}

const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim())
const sep = lines[0].includes(';') ? ';' : ','
const head = lines[0].split(sep).map((h) => h.trim().toLowerCase())
const iRef = head.indexOf('ref')
const iAmt = head.indexOf('amount')
if (iRef < 0 || iAmt < 0) {
  console.error('Intestazione attesa: ref,amount')
  process.exit(1)
}

let ok = 0, skipped = 0, failed = 0
for (const line of lines.slice(1)) {
  const cols = line.split(sep)
  const ref = cols[iRef]?.trim()
  const amount = Number(String(cols[iAmt] ?? '').trim().replace(',', '.'))
  try {
    if (await confirmDonation(ref, amount)) ok++
    else skipped++
  } catch (e) {
    failed++
    console.warn(`Riga non importata (${ref}): ${e.message}`)
  }
}
console.log(`Confermate: ${ok} · già confermate o ref sconosciuto: ${skipped} · errori: ${failed}`)
