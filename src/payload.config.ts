import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Regions } from './collections/Regions'
import { Incidents } from './collections/Incidents'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || (process.env.VERCEL ? 'https://truenorthradar.vercel.app' : 'http://localhost:3000'),
  cors: [
    'http://localhost:3000',
    'https://truenorthradar.vercel.app',
    'https://truenorthradar.eu.org',
  ],
  csrf: [
    'http://localhost:3000',
    'https://truenorthradar.vercel.app',
    'https://truenorthradar.eu.org',
  ],
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Regions, Incidents],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'local-dev-secret-key',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    push: true,
    client: {
      url: process.env.TURSO_DATABASE_URL || 'file:./.db',
      authToken: process.env.TURSO_AUTH_TOKEN,
    },
  }),
  sharp,
})