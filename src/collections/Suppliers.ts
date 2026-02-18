import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Suppliers: CollectionConfig = {
  slug: 'suppliers',
  labels: {
    singular: { en: 'Supplier', ar: 'مورد' },
    plural: { en: 'Suppliers', ar: 'الموردين' },
  },
  admin: {
    useAsTitle: 'name',
  },
  access: {
    create: checkPermission('suppliers', 'create'),
    read: checkPermission('suppliers', 'read', { archivedSupport: true }),
    update: checkPermission('suppliers', 'update'),
    delete: checkPermission('suppliers', 'delete'),
  },
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      required: true,
    },
    {
      name: 'contactPerson',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'email',
      type: 'email',
    },
    {
      name: 'taxNumber',
      label: { en: 'Tax Number', ar: 'الرقم الضريبي' },
      type: 'text',
    },
    {
      name: 'balance',
      label: { en: 'Balance (Credit/Debit)', ar: 'الرصيد (دائن/مدين)' },
      type: 'number',
      defaultValue: 0,
      admin: {
        description: {
          en: 'Positive: You owe them (Credit). Negative: They owe you (Debit).',
          ar: 'موجب: له أموال (دائن). سالب: عليه أموال (مدين).',
        },
      },
    },
    {
      name: 'isArchived',
      label: { en: 'Archived', ar: 'مؤرشف' },
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
  ],
}
