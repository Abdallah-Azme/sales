import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: { en: 'User', ar: 'مستخدم' },
    plural: { en: 'Users', ar: 'المستخدمين' },
  },
  admin: {
    useAsTitle: 'email',
  },
  access: {
    create: async (args) => {
      const {
        req: { user, payload },
      } = args
      if (!user) {
        const users = await payload.find({ collection: 'users', limit: 0 })
        if (users.totalDocs === 0) return true
      }
      return checkPermission('users', 'create')(args)
    },
    read: checkPermission('users', 'read'),
    update: checkPermission('users', 'update'),
    delete: checkPermission('users', 'delete'),
  },
  auth: true,
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      localized: true,
    },
    {
      name: 'role',
      label: { en: 'Role', ar: 'الدور' },
      type: 'relationship',
      relationTo: 'roles',
      required: false,
    },
  ],
}
