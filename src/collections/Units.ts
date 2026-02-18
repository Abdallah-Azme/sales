import type { CollectionConfig } from 'payload'

export const Units: CollectionConfig = {
  slug: 'units',
  labels: {
    singular: { en: 'Unit', ar: 'وحدة' },
    plural: { en: 'Units', ar: 'الوحدات' },
  },
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'abbreviation',
      label: { en: 'Abbreviation', ar: 'الاختصار' },
      type: 'text',
      required: true,
    },
  ],
}
