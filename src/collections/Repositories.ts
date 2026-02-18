import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Repositories: CollectionConfig = {
  slug: 'repositories',
  labels: {
    singular: { en: 'Repository', ar: 'مستودع' },
    plural: { en: 'Repositories', ar: 'المستودعات' },
  },
  admin: {
    useAsTitle: 'name',
    hidden: ({ user }) => !user,
  },
  access: {
    create: checkPermission('repositories', 'create'),
    read: checkPermission('repositories', 'read'),
    update: checkPermission('repositories', 'update'),
    delete: checkPermission('repositories', 'delete'),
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
      name: 'location',
      label: { en: 'Location', ar: 'الموقع' },
      type: 'text',
      localized: true,
    },
  ],
}
