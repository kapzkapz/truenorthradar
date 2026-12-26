import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Regions } from './collections/Regions'
import { Incidents } from './collections/Incidents'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: ' — TrueNorthRadar Control Room',
    },
    components: {
      graphics: {
        Logo: '/components/AdminLogo#AdminLogo',
        Icon: '/components/AdminLogo#AdminIcon',
      },
    },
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
    prodMigrations: migrations,
    client: {
      url: process.env.TURSO_DATABASE_URL || 'file:./.db',
      authToken: process.env.TURSO_AUTH_TOKEN,
    },
  }),
})