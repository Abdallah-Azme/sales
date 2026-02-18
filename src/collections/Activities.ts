import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Activities: CollectionConfig = {
  slug: 'activities',
  labels: {
    singular: { en: 'Activity', ar: 'نشاط' },
    plural: { en: 'Activities', ar: 'الأنشطة' },
  },
  admin: {
    useAsTitle: 'subject',
    defaultColumns: ['subject', 'type', 'client', 'lead', 'createdAt'],
  },
  access: {
    create: checkPermission('activities', 'create'),
    read: checkPermission('activities', 'read'),
    update: checkPermission('activities', 'update'),
    delete: checkPermission('activities', 'delete'),
  },
  fields: [
    {
      name: 'subject',
      label: { en: 'Subject', ar: 'الموضوع' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: { en: 'Type', ar: 'النوع' },
          type: 'select',
          required: true,
          defaultValue: 'note',
          options: [
            { label: { en: 'Note', ar: 'ملاحظة' }, value: 'note' },
            { label: { en: 'Phone Call', ar: 'اتصال هاتفي' }, value: 'call' },
            { label: { en: 'Meeting', ar: 'اجتماع' }, value: 'meeting' },
            { label: { en: 'WhatsApp', ar: 'واتساب' }, value: 'whatsapp' },
            { label: { en: 'Email', ar: 'بريد إلكتروني' }, value: 'email' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'date',
          type: 'date',
          defaultValue: () => new Date(),
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          admin: { width: '50%' },
        },
        {
          name: 'lead',
          type: 'relationship',
          relationTo: 'leads',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'content',
      type: 'richText',
      localized: true,
    },
  ],
}
