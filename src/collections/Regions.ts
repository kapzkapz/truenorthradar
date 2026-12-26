import type { CollectionConfig } from 'payload'

export const Regions: CollectionConfig = {
  slug: 'regions',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'regionCode', 'emergencyStatus', 'threatScore'],
  },
  access: {
    read: () => true,
  },
  fields: [
    { name: 'regionCode', type: 'text', required: true, unique: true },
    { name: 'name', type: 'text', required: true },
    {
      name: 'regionGroup',
      type: 'select',
      defaultValue: 'Canada',
      options: ['Canada', 'North America', 'Europe', 'Asia-Pacific', 'Global'],
    },
    { name: 'lat', type: 'number', required: true },
    { name: 'lng', type: 'number', required: true },
    { name: 'threatScore', type: 'number', defaultValue: 15, min: 0, max: 100 },
    {
      name: 'emergencyStatus',
      type: 'select',
      defaultValue: 'normal',
      options: [
        { label: 'Normal', value: 'normal' },
        { label: 'Gov Advisory', value: 'advisory' },
        { label: 'Supply / Utility Disruption', value: 'disruption' },
        { label: 'State of Emergency', value: 'emergency' },
      ],
    },
    { name: 'telecomStatus', type: 'select', defaultValue: 'normal', options: ['normal', 'degraded', 'blackout'] },
    { name: 'supplyChainStatus', type: 'select', defaultValue: 'normal', options: ['normal', 'delayed', 'shortage'] },
    { name: 'powerWaterStatus', type: 'select', defaultValue: 'normal', options: ['normal', 'advisory', 'outage'] },
    { name: 'healthcareStatus', type: 'select', defaultValue: 'normal', options: ['normal', 'diversion', 'emergency'] },
    { name: 'briefingSummary', type: 'textarea' },
  ],
}
