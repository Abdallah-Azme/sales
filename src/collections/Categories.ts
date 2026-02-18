import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: {
    singular: { en: 'Category', ar: 'تصنيف' },
    plural: { en: 'Categories', ar: 'التصنيفات' },
  },
  admin: {
    useAsTitle: 'name',
    hidden: ({ user }) => !user,
  },
  access: {
    create: checkPermission('categories', 'create'),
    read: checkPermission('categories', 'read'),
    update: checkPermission('categories', 'update'),
    delete: checkPermission('categories', 'delete'),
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
      name: 'slug',
      label: { en: 'Slug', ar: 'الاسم اللطيف (Slug)' },
      type: 'text',
      admin: {
        position: 'sidebar',
      },
      index: true,
      unique: true,
    },
  ],
}
