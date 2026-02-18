import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: {
    singular: { en: 'Lead', ar: 'عميل محتمل' },
    plural: { en: 'Leads', ar: 'العملاء المحتملين' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'status', 'source'],
  },
  access: {
    create: checkPermission('leads', 'create'),
    read: checkPermission('leads', 'read'),
    update: checkPermission('leads', 'update'),
    delete: checkPermission('leads', 'delete'),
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
      type: 'row',
      fields: [
        {
          name: 'phone',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'email',
          type: 'email',
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          label: { en: 'Status', ar: 'الحالة' },
          type: 'select',
          defaultValue: 'new',
          options: [
            { label: { en: 'New', ar: 'جديد' }, value: 'new' },
            { label: { en: 'Contacted', ar: 'تم التواصل' }, value: 'contacted' },
            { label: { en: 'Qualified', ar: 'مؤهل' }, value: 'qualified' },
            { label: { en: 'Converted', ar: 'تم التحويل' }, value: 'converted' },
            { label: { en: 'Lost', ar: 'خسارة' }, value: 'lost' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'source',
          label: { en: 'Source', ar: 'المصدر' },
          type: 'select',
          options: [
            { label: { en: 'WhatsApp', ar: 'واتساب' }, value: 'whatsapp' },
            { label: { en: 'Facebook', ar: 'فيسبوك' }, value: 'facebook' },
            { label: { en: 'Instagram', ar: 'انستجرام' }, value: 'instagram' },
            { label: { en: 'Referral', ar: 'إحالة/توصية' }, value: 'referral' },
            { label: { en: 'Other', ar: 'أخرى' }, value: 'other' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'notes',
      type: 'textarea',
      localized: true,
    },
  ],
}
