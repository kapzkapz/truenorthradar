import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://truenorthradar.ca'
  const staticRoutes = ['', '/guide', '/checklist', '/sources', '/about', '/developer']
  const regionCodes = [
    'ca-on', 'ca-qc', 'ca-bc', 'ca-ab', 'ca-mb', 'ca-sk',
    'ca-ns', 'ca-nb', 'ca-nl', 'ca-pe', 'ca-nt', 'ca-yt', 'ca-nu',
    'us', 'gb', 'de', 'jp', 'in', 'cn', 'fr', 'it', 'br', 'kr', 'au', 'nz',
  ]
  const now = new Date()

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: now,
      changeFrequency: (route === '' ? 'always' : 'weekly') as 'always' | 'weekly',
      priority: route === '' ? 1.0 : 0.85,
    })),
    ...regionCodes.map((code) => ({
      url: `${baseUrl}/region/${code}`,
      lastModified: now,
      changeFrequency: 'hourly' as const,
      priority: 0.8,
    })),
  ]
}