import type { MetadataRoute } from 'next'

const REGION_SLUGS = [
  'ca-on', 'ca-qc', 'ca-bc', 'ca-ab', 'ca-mb', 'ca-sk', 'ca-ns',
  'ca-nb', 'ca-nl', 'ca-pe', 'ca-nt', 'ca-yt', 'ca-nu',
  'us', 'gb', 'de', 'jp', 'in', 'cn', 'fr', 'it', 'br', 'kr', 'au', 'nz',
]

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.' + 'truenorthradar.ca'
  const now = new Date()

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...REGION_SLUGS.map((slug) => ({
      url: `${baseUrl}/region/${slug}`,
      lastModified: now,
      changeFrequency: 'hourly' as const,
      priority: slug.startsWith('ca-') ? 0.9 : 0.8,
    })),
  ]
}