import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Discounts: CollectionConfig = {
  slug: 'discounts',
  labels: {
    singular: { en: 'Discount', ar: 'خصم' },
    plural: { en: 'Discounts', ar: 'الخصومات' },
  },
  admin: {
    useAsTitle: 'name',
  },
  access: {
    create: checkPermission('discounts', 'create'),
    read: checkPermission('discounts', 'read'),
    update: checkPermission('discounts', 'update'),
    delete: checkPermission('discounts', 'delete'),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'code',
      label: { en: 'Coupon Code', ar: 'كود الكوبون' },
      type: 'text',
      unique: true,
      admin: {
        placeholder: { en: 'e.g. SUMMER2024', ar: 'مثال: SUMMER2024' },
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          label: { en: 'Type', ar: 'النوع' },
          type: 'select',
          defaultValue: 'percentage',
          options: [
            { label: { en: 'Percentage (%)', ar: 'نسبة مئوية (%)' }, value: 'percentage' },
            { label: { en: 'Fixed Amount', ar: 'مبلغ ثابت' }, value: 'fixed' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'value',
          label: { en: 'Value', ar: 'القيمة' },
          type: 'number',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'validUntil',
      label: { en: 'Valid Until', ar: 'صالح حتى' },
      type: 'date',
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
}
