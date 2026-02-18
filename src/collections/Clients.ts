import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Clients: CollectionConfig = {
  slug: 'clients',
  labels: {
    singular: { en: 'Client', ar: 'عميل' },
    plural: { en: 'Clients', ar: 'العملاء' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'credit', 'points'],
  },
  access: {
    create: checkPermission('clients', 'create'),
    read: checkPermission('clients', 'read', { archivedSupport: true }),
    update: checkPermission('clients', 'update'),
    delete: checkPermission('clients', 'delete'),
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
      name: 'taxNumber',
      label: { en: 'Tax Number', ar: 'الرقم الضريبي' },
      type: 'text',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'phone',
          type: 'text',
          unique: true,
          index: true,
          admin: {
            width: '50%',
          },
        },
        {
          name: 'email',
          type: 'email',
          admin: {
            width: '50%',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'creditLimit',
          type: 'number',
          defaultValue: 0,
          label: { en: 'Credit Limit', ar: 'حد الائتمان' },
          admin: {
            width: '33%',
          },
        },
        {
          name: 'points',
          type: 'number',
          defaultValue: 0,
          label: 'Loyalty Points',
          admin: {
            width: '33%',
          },
        },
        {
          name: 'currentBalance',
          type: 'number',
          defaultValue: 0,
          label: { en: 'Current Balance', ar: 'الرصيد الحالي' },
          admin: {
            width: '33%',
            description: {
              en: 'Positive: They owe you. Negative: You owe them.',
              ar: 'موجب: عليهم (مدين). سالب: لهم (دائن).',
            },
          },
        },
      ],
    },
    {
      name: 'address',
      type: 'textarea',
      localized: true,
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
