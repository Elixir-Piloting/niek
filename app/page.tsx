'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useQuery, useInfiniteQuery } from '@tanstack/react-query'
import { useDebounce } from 'use-debounce'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProductDialog } from '@/components/product-dialog'
import { ThemeToggle } from '@/components/theme-toggle'
import { Search, Filter, X } from 'lucide-react'
import Link from 'next/link'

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

interface Filters {
  search: string
  doeldieren: string
  werkzame_stoffen: string
  farmaceutische_vorm: string
  toedieningsweg: string
  afleverstatus: string
  sortBy: 'inschrijvingdatum' | 'spc_wijzig_datum'
  sortOrder: 'asc' | 'desc'
}

async function fetchProducts(filters: Filters, cursor?: string) {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.doeldieren && filters.doeldieren !== 'all') params.set('doeldieren', filters.doeldieren)
  if (filters.werkzame_stoffen && filters.werkzame_stoffen !== 'all') params.set('werkzame_stoffen', filters.werkzame_stoffen)
  if (filters.farmaceutische_vorm && filters.farmaceutische_vorm !== 'all') params.set('farmaceutische_vorm', filters.farmaceutische_vorm)
  if (filters.toedieningsweg && filters.toedieningsweg !== 'all') params.set('toedieningsweg', filters.toedieningsweg)
  if (filters.afleverstatus && filters.afleverstatus !== 'all') params.set('afleverstatus', filters.afleverstatus)
  if (cursor) params.set('cursor', cursor)
  params.set('limit', '50')
  params.set('sortBy', filters.sortBy)
  params.set('sortOrder', filters.sortOrder)

  const response = await fetch(`/api/products?${params.toString()}`)
  if (!response.ok) throw new Error('Failed to fetch products')
  return response.json()
}

async function fetchFilters() {
  const response = await fetch('/api/filters')
  if (!response.ok) throw new Error('Failed to fetch filters')
  return response.json()
}

export default function Home() {
  const [filters, setFilters] = useState<Filters>({
    search: '',
    doeldieren: 'all',
    werkzame_stoffen: 'all',
    farmaceutische_vorm: 'all',
    toedieningsweg: 'all',
    afleverstatus: 'all',
    sortBy: 'inschrijvingdatum',
    sortOrder: 'desc',
  })
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch] = useDebounce(searchInput, 500) // 500ms debounce
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  // Sync debounced search to filters
  useEffect(() => {
    setFilters((prev) => ({ ...prev, search: debouncedSearch }))
  }, [debouncedSearch])

  const { data: filterOptions } = useQuery({
    queryKey: ['filters'],
    queryFn: fetchFilters,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Memoize query filters to prevent unnecessary re-renders
  const queryFilters = useMemo(() => filters, [filters])

  // Use infinite query for infinite scroll
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
  } = useInfiniteQuery({
    queryKey: ['products', queryFilters],
    queryFn: ({ pageParam }) => fetchProducts(queryFilters, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 30 * 1000, // Cache for 30 seconds
  })

  // Infinite scroll observer
  const observerTarget = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { threshold: 0.1 }
    )

    const currentTarget = observerTarget.current
    if (currentTarget) {
      observer.observe(currentTarget)
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget)
      }
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  // Reset to first page when filters change
  useEffect(() => {
    // This will be handled by query key change
  }, [queryFilters])

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      doeldieren: 'all',
      werkzame_stoffen: 'all',
      farmaceutische_vorm: 'all',
      toedieningsweg: 'all',
      afleverstatus: 'all',
      sortBy: 'inschrijvingdatum',
      sortOrder: 'desc',
    })
  }

  const hasActiveFilters =
    filters.search ||
    (filters.doeldieren && filters.doeldieren !== 'all') ||
    (filters.werkzame_stoffen && filters.werkzame_stoffen !== 'all') ||
    (filters.farmaceutische_vorm && filters.farmaceutische_vorm !== 'all') ||
    (filters.toedieningsweg && filters.toedieningsweg !== 'all') ||
    (filters.afleverstatus && filters.afleverstatus !== 'all')

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">VetMed Library</h1>
              <p className="text-sm text-muted-foreground">
                Searchable catalogue of veterinary medicines
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/admin/manage">
                <Button variant="outline">Admin</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Search and Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Search & Filter
            </CardTitle>
            <CardDescription>Search and filter veterinary medicines</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by product name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Select
                value={filters.doeldieren}
                onValueChange={(value) => handleFilterChange('doeldieren', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Doeldieren (Target Species)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Species</SelectItem>
                  {filterOptions?.doeldieren?.map((species: string) => (
                    <SelectItem key={species} value={species}>
                      {species}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.werkzame_stoffen}
                onValueChange={(value) => handleFilterChange('werkzame_stoffen', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Werkzame Stoffen (Active Ingredient)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ingredients</SelectItem>
                  {filterOptions?.werkzame_stoffen?.map((ingredient: string) => (
                    <SelectItem key={ingredient} value={ingredient}>
                      {ingredient}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.farmaceutische_vorm}
                onValueChange={(value) => handleFilterChange('farmaceutische_vorm', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Farmaceutische Vorm" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Forms</SelectItem>
                  {filterOptions?.farmaceutische_vorm?.map((form: string) => (
                    <SelectItem key={form} value={form}>
                      {form}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.toedieningsweg}
                onValueChange={(value) => handleFilterChange('toedieningsweg', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Toedieningsweg" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Routes</SelectItem>
                  {filterOptions?.toedieningsweg?.map((route: string) => (
                    <SelectItem key={route} value={route}>
                      {route}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filters.afleverstatus}
                onValueChange={(value) => handleFilterChange('afleverstatus', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Afleverstatus" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {filterOptions?.afleverstatus?.map((status: string) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={`${filters.sortBy}-${filters.sortOrder}`}
                onValueChange={(value) => {
                  const [sortBy, sortOrder] = value.split('-')
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: sortBy as 'inschrijvingdatum' | 'spc_wijzig_datum',
                    sortOrder: sortOrder as 'asc' | 'desc',
                  }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inschrijvingdatum-desc">Registration Date (Newest)</SelectItem>
                  <SelectItem value="inschrijvingdatum-asc">Registration Date (Oldest)</SelectItem>
                  <SelectItem value="spc_wijzig_datum-desc">Last Update (Newest)</SelectItem>
                  <SelectItem value="spc_wijzig_datum-asc">Last Update (Oldest)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters} className="w-full">
                <X className="mr-2 h-4 w-4" />
                Clear All Filters
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading products...</p>
          </div>
        )}

        {error && (
          <div className="text-center py-12">
            <p className="text-destructive">Error loading products. Please try again.</p>
          </div>
        )}

        {data && (
          <>
            <div className="mb-4 text-sm text-muted-foreground">
              Showing {data.pages.reduce((acc, page) => acc + page.items.length, 0)} product
              {data.pages.reduce((acc, page) => acc + page.items.length, 0) !== 1 ? 's' : ''}
              {hasNextPage && ' (scroll for more...)'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {data.pages.map((page) =>
                page.items.map((product: Product) => (
                <Card
                  key={product.registratienummer}
                  className="cursor-pointer hover:bg-accent transition-colors h-full flex flex-col"
                  onClick={() => setSelectedProduct(product)}
                >
                  <CardHeader className="shrink-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base line-clamp-2">{product.productnaam}</CardTitle>
                        <CardDescription className="text-xs mt-1">
                          #{product.registratienummer}
                        </CardDescription>
                      </div>
                      {product.afleverstatus && (
                        <Badge
                          variant="secondary"
                          className="ml-2 shrink-0 text-xs max-w-[100px] line-clamp-1"
                          title={product.afleverstatus}
                        >
                          {product.afleverstatus.split(' - ')[0]}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {product.active_ingredients?.slice(0, 2).map((ing, idx) => (
                        <Badge
                          key={idx}
                          variant="outline"
                          className="text-xs max-w-[120px] line-clamp-1"
                          title={ing.werkzame_stoffen}
                        >
                          {ing.werkzame_stoffen}
                        </Badge>
                      ))}
                      {(product.active_ingredients?.length || 0) > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{(product.active_ingredients?.length || 0) - 2}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground mt-auto">
                      {product.doeldieren && (
                        <span className="line-clamp-1" title={product.doeldieren.split('#').join(', ')}>
                          {product.doeldieren.split('#').slice(0, 2).join(', ')}
                          {product.doeldieren.split('#').length > 2 && '...'}
                        </span>
                      )}
                      {product.farmaceutische_vorm && (
                        <span className="line-clamp-1">• {product.farmaceutische_vorm}</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
                ))
              )}
            </div>

            {/* Infinite scroll trigger */}
            <div ref={observerTarget} className="h-4" />

            {/* Loading indicator */}
            {isFetchingNextPage && (
              <div className="text-center py-4">
                <p className="text-muted-foreground">Loading more products...</p>
              </div>
            )}

            {data.pages[0]?.items.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No products found. Try adjusting your filters.</p>
              </div>
            )}
          </>
        )}
      </main>

      <ProductDialog
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProduct(null)
          }
        }}
      />
    </div>
  )
}
