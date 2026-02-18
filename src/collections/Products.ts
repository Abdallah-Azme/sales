import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: {
    singular: { en: 'Product', ar: 'منتج' },
    plural: { en: 'Products', ar: 'المنتجات' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sku', 'totalStock', 'category', 'updatedAt'],
    hidden: ({ user }) => !user,
  },
  access: {
    create: checkPermission('products', 'create'),
    read: checkPermission('products', 'read', { archivedSupport: true }),
    update: checkPermission('products', 'update'),
    delete: checkPermission('products', 'delete'),
  },
  endpoints: [
    {
      path: '/barcode/:code',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return new Response('Unauthorized', { status: 401 })
        const { code } = req.routeParams || {}
        if (!code) return new Response('Barcode is required', { status: 400 })

        try {
          // Search by primary SKU first
          const bySkuResult = await req.payload.find({
            collection: 'products',
            where: { sku: { equals: code as string } },
            depth: 2,
            limit: 1,
          })

          if (bySkuResult.docs.length > 0) {
            return Response.json(bySkuResult.docs[0])
          }

          // Then search by secondary barcodes
          const byBarcodeResult = await req.payload.find({
            collection: 'products',
            where: { 'multipleBarcodes.barcode': { equals: code as string } },
            depth: 2,
            limit: 1,
          })

          if (byBarcodeResult.docs.length > 0) {
            return Response.json(byBarcodeResult.docs[0])
          }

          return new Response('Product not found', { status: 404 })
        } catch (error) {
          console.error('Barcode lookup error:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
  ],

  fields: [
    {
      name: 'name',
      label: { en: 'Product Name', ar: 'اسم المنتج' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'image',
      label: { en: 'Product Image', ar: 'صورة المنتج' },
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'sku',
      type: 'text',
      label: { en: 'SKU / Main Barcode', ar: 'رمز المنتج / الباركود الرئيسي' },
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'multipleBarcodes',
      type: 'array',
      label: { en: 'Multiple Barcodes', ar: 'باركودات متعددة' },
      fields: [
        {
          name: 'barcode',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          type: 'relationship',
          relationTo: 'categories',
          label: { en: 'Category', ar: 'التصنيف' },
          required: true,
          admin: {
            width: '33%',
          },
        },
        {
          name: 'unit',
          type: 'relationship',
          relationTo: 'units',
          label: { en: 'Unit', ar: 'الوحدة' },
          required: true,
          admin: {
            width: '33%',
          },
        },
        {
          name: 'brand',
          type: 'relationship',
          relationTo: 'brands',
          label: { en: 'Brand', ar: 'الماركة' },
          admin: {
            width: '25%',
          },
        },
        {
          name: 'supplier',
          type: 'relationship',
          relationTo: 'suppliers',
          label: { en: 'Supplier', ar: 'المورد' },
          admin: {
            width: '25%',
          },
        },
        {
          name: 'minStockLevel',
          label: { en: 'Low Stock Threshold', ar: 'حد السحب الأدنى' },
          type: 'number',
          defaultValue: 10,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'pricing',
      type: 'group',
      label: { en: 'Pricing Details', ar: 'تفاصيل التسعير' },
      fields: [
        {
          name: 'currency',
          type: 'relationship',
          relationTo: 'currencies',
          required: true,
          admin: {
            description: 'The currency this product is priced in.',
          },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'purchasePrice',
              type: 'number',
              label: { en: 'Purchase Price', ar: 'سعر الشراء' },
              required: true,
              min: 0,
            },
            {
              name: 'retailPrice',
              type: 'number',
              label: { en: 'Retail Price', ar: 'سعر البيع (قطاعي)' },
              required: true,
              min: 0,
            },
            {
              name: 'wholesalePrice',
              type: 'number',
              label: { en: 'Wholesale Price', ar: 'سعر الجملة' },
              min: 0,
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'fullSalePrice',
              type: 'number',
              label: { en: 'Full Sale Price', ar: 'سعر بيع الجملة (كلي)' },
              min: 0,
            },
            {
              name: 'halfWholesalePrice',
              type: 'number',
              label: { en: 'Half Wholesale Price', ar: 'سعر نصف الجملة' },
              min: 0,
            },
          ],
        },
      ],
    },
    {
      name: 'unitConversions',
      type: 'array',
      label: { en: 'Unit Conversions / Multi-Units', ar: 'تحويلات الوحدات / وحدات متعددة' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'unit',
              type: 'relationship',
              relationTo: 'units',
              required: true,
              label: { en: 'Unit', ar: 'الوحدة' },
              admin: { width: '40%' },
            },
            {
              name: 'conversionFactor',
              type: 'number',
              required: true,
              label: { en: 'Conversion Factor', ar: 'عامل التحويل' },
              admin: {
                width: '30%',
                placeholder: 'e.g. 12 (if 1 Box = 12 Pieces)',
              },
            },
            {
              name: 'price',
              type: 'number',
              label: { en: 'Unit Price', ar: 'سعر هذه الوحدة' },
              admin: { width: '30%' },
            },
          ],
        },
      ],
    },
    {
      name: 'inventory',
      type: 'array',
      label: { en: 'Stock per Repository', ar: 'المخزون لكل مستودع' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'repository',
              type: 'relationship',
              relationTo: 'repositories',
              required: true,
              label: { en: 'Repository', ar: 'المستودع' },
              admin: {
                width: '40%',
              },
            },
            {
              name: 'quantity',
              type: 'number',
              defaultValue: 0,
              required: true,
              min: 0,
              label: { en: 'Quantity', ar: 'الكمية' },
              admin: {
                width: '30%',
              },
            },
            {
              name: 'wastage',
              type: 'number',
              defaultValue: 0,
              min: 0,
              label: { en: 'Wastage / Damaged', ar: 'تالف / هالك' },
              admin: {
                width: '15%',
                description: {
                  en: 'Items broken or lost.',
                  ar: 'عدد الوحدات التالفة أو المفقودة.',
                },
              },
            },
            {
              name: 'expiryDate',
              type: 'date',
              label: { en: 'Expiry Date', ar: 'تاريخ الانتهاء' },
              admin: {
                width: '15%',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'totalStock',
      type: 'number',
      label: { en: 'Total Stock', ar: 'إجمالي المخزون' },
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
      hooks: {
        afterRead: [
          ({ data, siblingData }) => {
            const inventory = data?.inventory || siblingData?.inventory || []
            return inventory.reduce((acc: number, item: any) => acc + (item.quantity || 0), 0)
          },
        ],
      },
    },
    {
      name: 'description',
      label: { en: 'Description / Notes', ar: 'الوصف / ملاحظات' },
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
