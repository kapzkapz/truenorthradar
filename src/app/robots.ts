import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = ['https://', 'www.', 'truenorthradar.', 'ca'].join('')

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about'],
        disallow: ['/admin', '/admin/*', '/api/*'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}