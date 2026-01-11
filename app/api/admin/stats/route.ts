import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const [totalProducts, totalIngredients, lastUpdated] = await Promise.all([
      prisma.product.count(),
      prisma.activeIngredient.count(),
      prisma.product.findFirst({
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
    ])

    return NextResponse.json({
      totalProducts,
      totalIngredients,
      lastUpdated: lastUpdated?.updatedAt || null,
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
