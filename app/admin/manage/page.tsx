'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/theme-toggle'
import { Upload, Download, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

async function fetchStats() {
  const response = await fetch('/api/admin/stats')
  if (!response.ok) throw new Error('Failed to fetch stats')
  return response.json()
}

async function ingestCSV(formData: FormData) {
  const response = await fetch('/api/admin/ingest', {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to ingest CSV')
  }
  return response.json()
}

export default function AdminManagePage() {
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const queryClient = useQueryClient()

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchStats,
  })

  const ingestMutation = useMutation({
    mutationFn: ingestCSV,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['filters'] })
      setFile(null)
      setUrl('')
    },
  })

  const handleFileUpload = () => {
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    ingestMutation.mutate(formData)
  }

  const handleUrlIngest = () => {
    if (!url.trim()) return

    const formData = new FormData()
    formData.append('url', url.trim())
    ingestMutation.mutate(formData)
  }

  const handleDefaultUrlIngest = () => {
    const formData = new FormData()
    ingestMutation.mutate(formData)
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Admin - Data Management</h1>
              <p className="text-sm text-muted-foreground">
                Manage CSV ingestion and database updates
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/">
                <Button variant="outline">Back to Search</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Statistics */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Database Statistics</CardTitle>
            <CardDescription>Current database status</CardDescription>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <p className="text-muted-foreground">Loading statistics...</p>
            ) : stats ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Total Products</p>
                  <p className="text-2xl font-bold">{stats.totalProducts.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Active Ingredients</p>
                  <p className="text-2xl font-bold">{stats.totalIngredients.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Updated</p>
                  <p className="text-sm font-medium">
                    {stats.lastUpdated
                      ? format(new Date(stats.lastUpdated), 'dd/MM/yyyy HH:mm')
                      : 'Never'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">No statistics available</p>
            )}
          </CardContent>
        </Card>

        {/* CSV Upload */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Manual CSV Upload</CardTitle>
            <CardDescription>Upload a CSV file to update the database</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="file">CSV File</Label>
              <Input
                id="file"
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-1"
              />
            </div>
            <Button
              onClick={handleFileUpload}
              disabled={!file || ingestMutation.isPending}
              className="w-full"
            >
              {ingestMutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload & Ingest CSV
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* URL Ingestion */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Ingest from URL</CardTitle>
            <CardDescription>Fetch and ingest CSV from a URL</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="url">CSV URL</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://www.diergeneesmiddeleninformatiebank.nl/metadatadib.csv"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button
              onClick={handleUrlIngest}
              disabled={!url.trim() || ingestMutation.isPending}
              className="w-full"
            >
              {ingestMutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Fetch & Ingest from URL
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Default URL Ingestion */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Ingest from Default URL</CardTitle>
            <CardDescription>
              Fetch and ingest from the official source URL
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleDefaultUrlIngest}
              disabled={ingestMutation.isPending}
              className="w-full"
              variant="outline"
            >
              {ingestMutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Ingest from Official Source
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {ingestMutation.isError && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                <div>
                  <p className="font-semibold">Error</p>
                  <p className="text-sm">
                    {ingestMutation.error instanceof Error
                      ? ingestMutation.error.message
                      : 'An error occurred'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {ingestMutation.isSuccess && ingestMutation.data && (
          <Card className="border-green-500">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <CheckCircle2 className="h-5 w-5" />
                <div>
                  <p className="font-semibold">Success!</p>
                  <div className="text-sm mt-2 space-y-1">
                    <p>
                      <strong>Total processed:</strong>{' '}
                      {ingestMutation.data.stats.total.toLocaleString()}
                    </p>
                    <p>
                      <strong>Created:</strong>{' '}
                      {ingestMutation.data.stats.created.toLocaleString()}
                    </p>
                    <p>
                      <strong>Updated:</strong>{' '}
                      {ingestMutation.data.stats.updated.toLocaleString()}
                    </p>
                    {ingestMutation.data.stats.errors > 0 && (
                      <p className="text-amber-600 dark:text-amber-400">
                        <strong>Errors:</strong> {ingestMutation.data.stats.errors}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
