import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/region/'],
        disallow: ['/admin', '/api/'],
      },
    ],
    sitemap: 'https://www.' + 'truenorthradar.ca',
  }
}