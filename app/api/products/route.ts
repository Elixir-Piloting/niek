import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const searchSchema = z.object({
  search: z.string().optional(),
  doeldieren: z.string().optional(),
  werkzame_stoffen: z.string().optional(),
  farmaceutische_vorm: z.string().optional(),
  toedieningsweg: z.string().optional(),
  afleverstatus: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
  sortBy: z.enum(['inschrijvingdatum', 'spc_wijzig_datum']).default('inschrijvingdatum'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    // Convert null to undefined for Zod (searchParams.get returns null, but Zod expects undefined)
    const getParam = (key: string) => searchParams.get(key) ?? undefined
    
    const params = searchSchema.parse({
      search: getParam('search'),
      doeldieren: getParam('doeldieren'),
      werkzame_stoffen: getParam('werkzame_stoffen'),
      farmaceutische_vorm: getParam('farmaceutische_vorm'),
      toedieningsweg: getParam('toedieningsweg'),
      afleverstatus: getParam('afleverstatus'),
      cursor: getParam('cursor'),
      limit: getParam('limit'),
      sortBy: getParam('sortBy'),
      sortOrder: getParam('sortOrder'),
    })

    const where: any = {}

    // Text search on product name - use case-insensitive search with minimum length
    if (params.search && params.search.trim().length >= 2) {
      where.productnaam = {
        contains: params.search.trim(),
        mode: 'insensitive',
      }
    } else if (params.search && params.search.trim().length < 2) {
      // Don't search if less than 2 characters to avoid slow queries
      where.registratienummer = { equals: -1 } // Return no results
    }

    // Filter by target species
    if (params.doeldieren) {
      where.doeldieren = {
        contains: params.doeldieren,
        mode: 'insensitive',
      }
    }

    // Filter by pharmaceutical form
    if (params.farmaceutische_vorm) {
      where.farmaceutische_vorm = {
        contains: params.farmaceutische_vorm,
        mode: 'insensitive',
      }
    }

    // Filter by administration route
    if (params.toedieningsweg) {
      where.toedieningsweg = {
        contains: params.toedieningsweg,
        mode: 'insensitive',
      }
    }

    // Filter by availability status
    if (params.afleverstatus) {
      where.afleverstatus = {
        contains: params.afleverstatus,
        mode: 'insensitive',
      }
    }

    // Filter by active ingredient
    if (params.werkzame_stoffen) {
      where.active_ingredients = {
        some: {
          werkzame_stoffen: {
            contains: params.werkzame_stoffen,
            mode: 'insensitive',
          },
        },
      }
    }

    // Cursor-based pagination
    // We use registratienummer as cursor for all cases for simplicity and performance
    if (params.cursor) {
      const cursorValue = parseInt(params.cursor, 10)
      if (isNaN(cursorValue)) {
        return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 })
      }
      where.registratienummer = params.sortOrder === 'desc' ? { lt: cursorValue } : { gt: cursorValue }
    }

    // Order by - must be an array when using select with multiple order fields
    let orderBy: any[]
    if (params.sortBy === 'inschrijvingdatum') {
      orderBy = [
        { inschrijvingdatum: params.sortOrder },
        { registratienummer: params.sortOrder }, // Secondary sort for consistency
      ]
    } else {
      orderBy = [
        { spc_wijzig_datum: params.sortOrder },
        { registratienummer: params.sortOrder }, // Secondary sort for consistency
      ]
    }

    // Build select object - include all fields needed for dialog to avoid extra fetch
    const selectFields: any = {
      registratienummer: true,
      soort: true,
      productnaam: true,
      inschrijvingdatum: true,
      datum_uitgeschreven_ingetrokken: true,
      handelsvergunninghouder: true,
      afleverstatus: true,
      farmaceutische_vorm: true,
      procedure_nummer: true,
      toedieningsweg: true,
      spc_etiket_bijsluiter: true,
      spc_wijzig_datum: true,
      public_assessment_report: true,
      atcvet: true,
      webpagina_diergeneesmiddel: true,
      doeldieren: true,
      wachttermijnen: true,
      partijkeuringsen: true,
      besluiten: true,
      active_ingredients: {
        select: {
          id: true,
          werkzame_stoffen: true,
          atcvet: true,
        },
      },
    }

    // Include sort field in select if we're ordering by it
    if (params.sortBy === 'inschrijvingdatum') {
      selectFields.inschrijvingdatum = true
    } else {
      selectFields.spc_wijzig_datum = true
    }

    // Optimize query - only select fields we need
    const products = await prisma.product.findMany({
      where,
      select: selectFields,
      orderBy,
      take: params.limit + 1, // Take one extra to check if there's a next page
    })

    const hasNextPage = products.length > params.limit
    const items = hasNextPage ? products.slice(0, params.limit) : products
    const nextCursor = hasNextPage ? items[items.length - 1].registratienummer.toString() : null

    return NextResponse.json({
      items,
      nextCursor,
      hasNextPage,
    })
  } catch (error) {
    console.error('Error fetching products:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid query parameters', details: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
