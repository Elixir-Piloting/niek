import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Use groupBy for better performance - only get distinct values
    const [
      doeldieren,
      farmaceutische_vorm,
      toedieningsweg,
      afleverstatus,
      werkzame_stoffen,
    ] = await Promise.all([
      prisma.product.groupBy({
        by: ['doeldieren'],
        where: { doeldieren: { not: null } },
      }),
      prisma.product.groupBy({
        by: ['farmaceutische_vorm'],
        where: { farmaceutische_vorm: { not: null } },
      }),
      prisma.product.groupBy({
        by: ['toedieningsweg'],
        where: { toedieningsweg: { not: null } },
      }),
      prisma.product.groupBy({
        by: ['afleverstatus'],
        where: { afleverstatus: { not: null } },
      }),
      prisma.activeIngredient.groupBy({
        by: ['werkzame_stoffen'],
      }),
    ])

    // Process doeldieren (can contain multiple values separated by #)
    const doeldierenSet = new Set<string>()
    doeldieren.forEach((item) => {
      if (item.doeldieren) {
        item.doeldieren.split('#').forEach((d) => {
          const trimmed = d.trim()
          if (trimmed) doeldierenSet.add(trimmed)
        })
      }
    })

    const response = NextResponse.json({
      doeldieren: Array.from(doeldierenSet).sort(),
      farmaceutische_vorm: farmaceutische_vorm
        .map((f) => f.farmaceutische_vorm)
        .filter(Boolean)
        .sort(),
      toedieningsweg: toedieningsweg
        .map((t) => t.toedieningsweg)
        .filter(Boolean)
        .sort(),
      afleverstatus: afleverstatus
        .map((a) => a.afleverstatus)
        .filter(Boolean)
        .sort(),
      werkzame_stoffen: werkzame_stoffen
        .map((w) => w.werkzame_stoffen)
        .filter(Boolean)
        .sort(),
    })

    // Cache filters for 5 minutes
    response.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
    
    return response
  } catch (error) {
    console.error('Error fetching filters:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
