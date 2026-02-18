import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const InventoryActivities: CollectionConfig = {
  slug: 'inventory-activities',
  labels: {
    singular: { en: 'Inventory Activity', ar: 'حركة مخزونية' },
    plural: { en: 'Inventory Activities', ar: 'حركات المخزون' },
  },
  admin: {
    useAsTitle: 'type',
    defaultColumns: ['type', 'product', 'repository', 'quantity', 'createdAt'],
  },
  access: {
    create: checkPermission('inventory-activities', 'create'),
    read: checkPermission('inventory-activities', 'read'),
    // Activities are logs -> often readonly or create-only. But admin might need update/delete?
    // Let's allow standard CRUD but usually people don't edit logs.
    // For safety, I'll allow it via permission.
    update: checkPermission('inventory-activities', 'update'),
    delete: checkPermission('inventory-activities', 'delete'),
  },
  fields: [
    {
      name: 'type',
      label: { en: 'Type', ar: 'النوع' },
      type: 'select',
      required: true,
      options: [
        { label: { en: 'Stock In (Purchase/Return)', ar: 'إدخال (شراء/مرتجع)' }, value: 'in' },
        { label: { en: 'Stock Out (Sale/Adjustment)', ar: 'إخراج (بيع/تسوية)' }, value: 'out' },
        { label: { en: 'Internal Transfer', ar: 'نقل داخلي' }, value: 'transfer' },
        { label: { en: 'Waste / Loss (Damaged)', ar: 'هالك / مفقود (تالف)' }, value: 'waste' },
        { label: { en: 'Expired Stock', ar: 'مواد منتهية الصلاحية' }, value: 'expiry' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'product',
          type: 'relationship',
          relationTo: 'products',
          required: true,
          admin: {
            width: '50%',
          },
        },
        {
          name: 'quantity',
          type: 'number',
          required: true,
          min: 1,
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
          name: 'fromRepository',
          type: 'relationship',
          relationTo: 'repositories',
          admin: {
            width: '50%',
            condition: (data) => data.type === 'transfer' || data.type === 'out',
          },
        },
        {
          name: 'toRepository',
          type: 'relationship',
          relationTo: 'repositories',
          admin: {
            width: '50%',
            condition: (data) => data.type === 'transfer' || data.type === 'in',
          },
        },
      ],
    },
    {
      name: 'note',
      type: 'textarea',
    },
    {
      name: 'performedBy',
      label: { en: 'Performed By', ar: 'المستخدم' },
      type: 'relationship',
      relationTo: 'users',
      admin: {
        readOnly: true,
      },
    },
  ],
}
