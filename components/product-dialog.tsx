'use client'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ExternalLink, FileText } from 'lucide-react'
import { format } from 'date-fns'

interface ActiveIngredient {
  id: number
  werkzame_stoffen: string
  atcvet: string | null
}

interface Product {
  registratienummer: number
  soort?: string | null
  productnaam: string
  inschrijvingdatum?: Date | string | null
  datum_uitgeschreven_ingetrokken?: Date | string | null
  handelsvergunninghouder?: string | null
  afleverstatus?: string | null
  farmaceutische_vorm?: string | null
  procedure_nummer?: string | null
  toedieningsweg?: string | null
  spc_etiket_bijsluiter?: string | null
  spc_wijzig_datum?: Date | string | null
  public_assessment_report?: string | null
  atcvet?: string | null
  webpagina_diergeneesmiddel?: string | null
  doeldieren?: string | null
  wachttermijnen?: string | null
  partijkeuringsen?: string | null
  besluiten?: string | null
  active_ingredients?: ActiveIngredient[]
}

interface ProductDialogProps {
  product: Product | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProductDialog({ product, open, onOpenChange }: ProductDialogProps) {
  if (!product) return null

  const formatDate = (date: Date | string | null | undefined) => {
    if (!date) return 'N/A'
    return format(new Date(date), 'dd/MM/yyyy')
  }

  const parseDecisions = (decisions: string | null) => {
    if (!decisions) return []
    return decisions.split('#').filter(Boolean).map((d) => d.trim())
  }

  const parseTargetSpecies = (species: string | null) => {
    if (!species) return []
    return species.split('#').filter(Boolean).map((s) => s.trim())
  }

  const parseWaitingPeriods = (periods: string | null) => {
    if (!periods) return []
    return periods.split('#').map((p) => {
      const [doeldier, product, termijn] = p.split('~')
      return { doeldier: doeldier?.trim(), product: product?.trim(), termijn: termijn?.trim() }
    })
  }

  const parseBatchInspections = (inspections: string | null) => {
    if (!inspections) return []
    return inspections.split('#').map((i) => {
      const [kenmerk, nummer, datum] = i.split('~')
      return { kenmerk: kenmerk?.trim(), nummer: nummer?.trim(), datum: datum?.trim() }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{product.productnaam}</DialogTitle>
          <DialogDescription>
            Registratienummer: {product.registratienummer}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">Soort</h3>
              <p>{product.soort || 'N/A'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                Handelsvergunninghouder
              </h3>
              <p>{product.handelsvergunninghouder || 'N/A'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                Inschrijvingdatum
              </h3>
              <p>{formatDate(product.inschrijvingdatum)}</p>
            </div>
            {product.datum_uitgeschreven_ingetrokken && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                  Uitgeschreven/Ingetrokken
                </h3>
                <p>{formatDate(product.datum_uitgeschreven_ingetrokken)}</p>
              </div>
            )}
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">Afleverstatus</h3>
              <p className="text-sm break-words">{product.afleverstatus || 'N/A'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                Farmaceutische vorm
              </h3>
              <p>{product.farmaceutische_vorm || 'N/A'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                Procedure nummer
              </h3>
              <p>{product.procedure_nummer || 'N/A'}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-1">Toedieningsweg</h3>
              <p>{product.toedieningsweg || 'N/A'}</p>
            </div>
            {product.spc_wijzig_datum && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-1">
                  SPC Wijzig Datum
                </h3>
                <p>{formatDate(product.spc_wijzig_datum)}</p>
              </div>
            )}
            {product.atcvet && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-1">ATCVET</h3>
                <p>{product.atcvet}</p>
              </div>
            )}
          </div>

          {/* Active Ingredients */}
          {product.active_ingredients && product.active_ingredients.length > 0 && (
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">
                Werkzame stoffen
              </h3>
              <p className="text-sm whitespace-normal text-wrap">
                {product.active_ingredients.map((ing) => {
                  const text = ing.werkzame_stoffen + (ing.atcvet ? ` (${ing.atcvet})` : '')
                  return text
                }).join(', ')}
              </p>
            </div>
          )}

          {/* Target Species */}
          {product.doeldieren && (
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Doeldieren</h3>
              <div className="flex flex-wrap gap-2">
                {parseTargetSpecies(product.doeldieren).map((species, idx) => (
                  <Badge key={idx} variant="secondary">
                    {species}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Waiting Periods */}
          {product.wachttermijnen && (
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Wachttermijnen</h3>
              <div className="space-y-1">
                {parseWaitingPeriods(product.wachttermijnen).map((wp, idx) => (
                  <div key={idx} className="text-sm">
                    <span className="font-medium">{wp.doeldier}</span> - {wp.product}:{' '}
                    <span className="font-medium">{wp.termijn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Batch Inspections */}
          {product.partijkeuringsen && (
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">
                Partijkeuringen
              </h3>
              <div className="space-y-1">
                {parseBatchInspections(product.partijkeuringsen).map((bi, idx) => (
                  <div key={idx} className="text-sm">
                    {bi.kenmerk} - {bi.nummer} ({bi.datum})
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Links */}
          <div className="flex flex-wrap gap-2 pt-4 border-t">
            {product.spc_etiket_bijsluiter && (
              <Button
                variant="outline"
                size="sm"
                asChild
              >
                <a
                  href={product.spc_etiket_bijsluiter}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  SPC, Etiket en Bijsluiter
                </a>
              </Button>
            )}
            {product.public_assessment_report && (
              <Button
                variant="outline"
                size="sm"
                asChild
              >
                <a
                  href={product.public_assessment_report}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Public Assessment Report
                </a>
              </Button>
            )}
            {product.webpagina_diergeneesmiddel && (
              <Button
                variant="outline"
                size="sm"
                asChild
              >
                <a
                  href={product.webpagina_diergeneesmiddel}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Officiële Webpagina
                </a>
              </Button>
            )}
            {product.besluiten && (
              <div className="w-full mt-2">
                <h3 className="font-semibold text-sm text-muted-foreground mb-2">Besluiten</h3>
                <div className="flex flex-wrap gap-2">
                  {parseDecisions(product.besluiten).map((decision, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a href={decision} target="_blank" rel="noopener noreferrer">
                        <FileText className="mr-2 h-4 w-4" />
                        Besluit {idx + 1}
                      </a>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
