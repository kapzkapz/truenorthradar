import type { CollectionConfig } from 'payload'

export const Incidents: CollectionConfig = {
  slug: 'incidents',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'regionCode', 'sourceFeed', 'createdAt'],
  },
  access: {
    read: () => true,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        { label: 'DDoS Attack', value: 'ddos' },
        { label: 'Hacked Website / Defacement', value: 'hacked_site' },
        { label: 'Ransomware', value: 'ransomware' },
        { label: 'Internet / Power Outage', value: 'outage' },
        { label: 'Food / Fuel Supply Chain', value: 'supply_chain' },
        { label: 'Gov Emergency Declaration', value: 'emergency' },
      ],
    },
    { name: 'regionCode', type: 'text', required: true },
    { name: 'sourceFeed', type: 'text', defaultValue: 'Manual' },
    { name: 'sourceLat', type: 'number' },
    { name: 'sourceLng', type: 'number' },
    { name: 'targetLat', type: 'number' },
    { name: 'targetLng', type: 'number' },
    { name: 'externalUrl', type: 'text' },
  ],
}
