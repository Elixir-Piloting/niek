import { parse } from 'csv-parse/sync'
import { parse as parseDate } from 'date-fns'

export interface CSVRow {
  REGISTRATIENUMMER: string
  SOORT: string
  PRODUCTNAAM: string
  'INSCHRIJVINGSDATUM': string
  'DATUM UITGESCHREVEN/INGETROKKEN': string
  HANDELSVERGUNNINGHOUDER: string
  AFLEVERSTATUS: string
  'FARMACEUTISCHE VORM': string
  PROCEDURENUMMER: string
  TOEDIENINGSWEG: string
  'SPC, ETIKET EN BIJSLUITER': string
  SPC_WIJZIG_DATUM: string
  'PUBLIC ASSESSMENT REPORT': string
  ATCVET: string
  'WERKZAME STOFFEN': string
  'WEBPAGINA DIERGENEESMIDDEL': string
  DOELDIEREN: string
  'WACHTTERMIJNEN:doeldier~product~termijn': string
  'PARTIJKEURINGEN:kenmerk~nummer~datum': string
  BESLUITEN: string
}

export interface ParsedProduct {
  registratienummer: number
  soort: string | null
  productnaam: string
  inschrijvingdatum: Date | null
  datum_uitgeschreven_ingetrokken: Date | null
  handelsvergunninghouder: string | null
  afleverstatus: string | null
  farmaceutische_vorm: string | null
  procedure_nummer: string | null
  toedieningsweg: string | null
  spc_etiket_bijsluiter: string | null
  spc_wijzig_datum: Date | null
  public_assessment_report: string | null
  atcvet: string | null
  webpagina_diergeneesmiddel: string | null
  doeldieren: string | null
  wachttermijnen: string | null
  partijkeuringsen: string | null
  besluiten: string | null
  activeIngredients: Array<{
    werkzame_stoffen: string
    atcvet: string | null
  }>
}

function parseDateField(dateStr: string | undefined): Date | null {
  if (!dateStr || dateStr.trim() === '') return null
  try {
    // Format: YYYY/MM/DD or YYYY-MM-DD
    const normalized = dateStr.trim().replace(/-/g, '/')
    return parseDate(normalized, 'yyyy/MM/dd', new Date())
  } catch {
    return null
  }
}

function parseATCVET(atcvet: string | undefined): { code: string | null; name: string } {
  if (!atcvet || atcvet.trim() === '') return { code: null, name: '' }
  
  // Format: "QP53AX23 - Pyriproxifen" or just "QP53AX23"
  const match = atcvet.match(/^([A-Z0-9]+)(?:\s*-\s*(.+))?$/)
  if (match) {
    return {
      code: match[1],
      name: match[2]?.trim() || ''
    }
  }
  return { code: null, name: atcvet }
}

export function parseCSV(csvContent: string): ParsedProduct[] {
  let records: CSVRow[]
  
  try {
    records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      delimiter: '|',
      trim: true,
      relax_quotes: true,
      relax_column_count: true,
      skip_records_with_error: true,
      quote: false, // Disable quote handling since CSV uses pipe delimiter
    }) as CSVRow[]
  } catch (error) {
    console.error('CSV parsing error:', error)
    // Try with even more relaxed settings
    try {
      records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        delimiter: '|',
        trim: true,
        relax_quotes: true,
        relax_column_count: true,
        skip_records_with_error: true,
        quote: false,
        escape: false,
      }) as CSVRow[]
    } catch (fallbackError) {
      console.error('CSV parsing fallback error:', fallbackError)
      throw new Error(`Failed to parse CSV: ${fallbackError instanceof Error ? fallbackError.message : 'Unknown error'}`)
    }
  }

  const products: ParsedProduct[] = []

  for (const row of records) {
    if (!row.REGISTRATIENUMMER || row.REGISTRATIENUMMER.trim() === '') {
      continue
    }

    const registratienummer = parseInt(row.REGISTRATIENUMMER, 10)
    if (isNaN(registratienummer)) {
      continue
    }

    // Parse active ingredients (can be multiple, separated by #)
    const werkzameStoffen = row['WERKZAME STOFFEN']?.split('#').map(s => s.trim()).filter(Boolean) || []
    const atcvetFull = row.ATCVET || ''
    
    // If there's one ATCVET code, try to match it with ingredients
    // Otherwise, split ATCVET by # if multiple
    const atcvetParts = atcvetFull.split('#').map(s => s.trim()).filter(Boolean)
    
    const activeIngredients = werkzameStoffen.map((stoff, index) => {
      // Try to match ATCVET code with ingredient
      let atcvetCode: string | null = null
      if (atcvetParts.length > 0) {
        if (atcvetParts.length === 1 && werkzameStoffen.length === 1) {
          // Single ATCVET for single ingredient
          const parsed = parseATCVET(atcvetParts[0])
          atcvetCode = parsed.code
        } else if (index < atcvetParts.length) {
          // Multiple ATCVET codes, match by index
          const parsed = parseATCVET(atcvetParts[index])
          atcvetCode = parsed.code
        }
      }
      
      return {
        werkzame_stoffen: stoff,
        atcvet: atcvetCode,
      }
    })

    // If no ingredients but ATCVET exists, create one entry
    if (activeIngredients.length === 0 && atcvetFull) {
      const parsed = parseATCVET(atcvetFull)
      activeIngredients.push({
        werkzame_stoffen: parsed.name || atcvetFull,
        atcvet: parsed.code,
      })
    }

    const product: ParsedProduct = {
      registratienummer,
      soort: row.SOORT?.trim() || null,
      productnaam: row.PRODUCTNAAM?.trim() || '',
      inschrijvingdatum: parseDateField(row.INSCHRIJVINGSDATUM),
      datum_uitgeschreven_ingetrokken: parseDateField(row['DATUM UITGESCHREVEN/INGETROKKEN']),
      handelsvergunninghouder: row.HANDELSVERGUNNINGHOUDER?.trim() || null,
      afleverstatus: row.AFLEVERSTATUS?.trim() || null,
      farmaceutische_vorm: row['FARMACEUTISCHE VORM']?.trim() || null,
      procedure_nummer: row.PROCEDURENUMMER?.trim() || null,
      toedieningsweg: row.TOEDIENINGSWEG?.trim() || null,
      spc_etiket_bijsluiter: row['SPC, ETIKET EN BIJSLUITER']?.trim() || null,
      spc_wijzig_datum: parseDateField(row.SPC_WIJZIG_DATUM),
      public_assessment_report: row['PUBLIC ASSESSMENT REPORT']?.trim() || null,
      atcvet: row.ATCVET?.trim() || null,
      webpagina_diergeneesmiddel: row['WEBPAGINA DIERGENEESMIDDEL']?.trim() || null,
      doeldieren: row.DOELDIEREN?.trim() || null,
      wachttermijnen: row['WACHTTERMIJNEN:doeldier~product~termijn']?.trim() || null,
      partijkeuringsen: row['PARTIJKEURINGEN:kenmerk~nummer~datum']?.trim() || null,
      besluiten: row.BESLUITEN?.trim() || null,
      activeIngredients,
    }

    products.push(product)
  }

  return products
}
