import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const registratienummer = parseInt(id, 10)

    if (isNaN(registratienummer)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 })
    }

    // Use select instead of include for better performance
    const product = await prisma.product.findUnique({
      where: { registratienummer },
      select: {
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
      },
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    return NextResponse.json(product)
  } catch (error) {
    console.error('Error fetching product:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
