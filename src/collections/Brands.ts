import type { CollectionConfig } from 'payload'

export const Brands: CollectionConfig = {
  slug: 'brands',
  labels: {
    singular: { en: 'Brand', ar: 'علامة تجارية' },
    plural: { en: 'Brands', ar: 'العلامات التجارية' },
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
      name: 'logo',
      label: { en: 'Logo', ar: 'الشعار' },
      type: 'upload',
      relationTo: 'media',
    },
  ],
}
