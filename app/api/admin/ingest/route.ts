import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { parseCSV } from '@/lib/csv-parser'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const url = formData.get('url') as string | null

    let csvContent: string

    if (file) {
      // Manual upload
      csvContent = await file.text()
    } else if (url) {
      // Fetch from URL
      const response = await fetch(url)
      if (!response.ok) {
        return NextResponse.json({ error: 'Failed to fetch CSV from URL' }, { status: 400 })
      }
      csvContent = await response.text()
    } else {
      // Try default URL
      const defaultUrl = 'https://www.diergeneesmiddeleninformatiebank.nl/metadatadib.csv'
      const response = await fetch(defaultUrl)
      if (!response.ok) {
        return NextResponse.json({ error: 'Failed to fetch CSV from default URL' }, { status: 400 })
      }
      csvContent = await response.text()
    }

    const parsedProducts = parseCSV(csvContent)

    let created = 0
    let updated = 0
    let errors = 0

    for (const productData of parsedProducts) {
      try {
        const { activeIngredients, ...productFields } = productData

        // Upsert product
        const product = await prisma.product.upsert({
          where: { registratienummer: productData.registratienummer },
          update: productFields,
          create: productFields,
        })

        // Delete existing active ingredients
        await prisma.activeIngredient.deleteMany({
          where: { productId: product.registratienummer },
        })

        // Create new active ingredients
        if (activeIngredients.length > 0) {
          await prisma.activeIngredient.createMany({
            data: activeIngredients.map(ing => ({
              productId: product.registratienummer,
              werkzame_stoffen: ing.werkzame_stoffen,
              atcvet: ing.atcvet,
            })),
          })
        }

        // Check if this was an update or create
        const existing = await prisma.product.findUnique({
          where: { registratienummer: productData.registratienummer },
        })

        if (existing && existing.updatedAt < product.updatedAt) {
          updated++
        } else {
          created++
        }
      } catch (error) {
        console.error(`Error processing product ${productData.registratienummer}:`, error)
        errors++
      }
    }

    return NextResponse.json({
      success: true,
      stats: {
        total: parsedProducts.length,
        created,
        updated,
        errors,
      },
    })
  } catch (error) {
    console.error('Error ingesting CSV:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
