import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { en: 'Media', ar: 'وسائط' },
    plural: { en: 'Media', ar: 'الوسائط' },
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      label: { en: 'Alt Text', ar: 'النص البديل' },
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
