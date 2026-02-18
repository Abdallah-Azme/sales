import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Roles: CollectionConfig = {
  slug: 'roles',
  labels: {
    singular: { en: 'Role', ar: 'دور' },
    plural: { en: 'Roles', ar: 'الأدوار' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'updatedAt'],
    hidden: ({ user }) => !user,
  },
  access: {
    create: checkPermission('roles', 'create'),
    read: checkPermission('roles', 'read'),
    update: checkPermission('roles', 'update'),
    delete: checkPermission('roles', 'delete'),
  },
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      required: true,
      unique: true,
      localized: true,
    },
    {
      name: 'permissions',
      label: { en: 'Permissions', ar: 'الصلاحيات' },
      type: 'array',
      labels: {
        singular: { en: 'Permission', ar: 'صلاحية' },
        plural: { en: 'Permissions', ar: 'صلاحيات' },
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'resource',
              label: { en: 'Resource', ar: 'المورد' },
              type: 'select',
              required: true,
              options: [
                { label: { en: 'Users', ar: 'المستخدمين' }, value: 'users' },
                { label: { en: 'Roles', ar: 'الأدوار' }, value: 'roles' },
                { label: { en: 'Products', ar: 'المنتجات' }, value: 'products' },
                { label: { en: 'Invoices', ar: 'الفواتير' }, value: 'invoices' },
                { label: { en: 'Clients', ar: 'العملاء' }, value: 'clients' },
                { label: { en: 'Suppliers', ar: 'الموردين' }, value: 'suppliers' },
                { label: { en: 'Purchase Orders', ar: 'أوامر الشراء' }, value: 'purchase-orders' },
                { label: { en: 'Quotes', ar: 'عروض الأسعار' }, value: 'quotes' },
                { label: { en: 'Sales Returns', ar: 'مرتجع المبيعات' }, value: 'sales-returns' },
                {
                  label: { en: 'Purchase Returns', ar: 'مرتجع المشتريات' },
                  value: 'purchase-returns',
                },
                { label: { en: 'Treasuries', ar: 'الخزائن' }, value: 'treasuries' },
                {
                  label: { en: 'Treasury Transactions', ar: 'حركات الخزينة' },
                  value: 'treasury-transactions',
                },
                {
                  label: { en: 'Treasury Transfers', ar: 'التحويلات المالية' },
                  value: 'treasury-transfers',
                },
                { label: { en: 'Expenses', ar: 'المصروفات' }, value: 'expenses' },
                { label: { en: 'Payroll Runs', ar: 'مسيرات الرواتب' }, value: 'payroll-runs' },
                { label: { en: 'Employees', ar: 'الموظفين' }, value: 'employees' },
                { label: { en: 'Installments', ar: 'الأقساط' }, value: 'installments' },
                {
                  label: { en: 'Stock Adjustments', ar: 'تسويات المخزون' },
                  value: 'stock-adjustments',
                },
                {
                  label: { en: 'Inventory Activities', ar: 'حركات المخزون' },
                  value: 'inventory-activities',
                },
                { label: { en: 'Discounts', ar: 'الخصومات' }, value: 'discounts' },
                { label: { en: 'Repositories', ar: 'المستودعات' }, value: 'repositories' },
                { label: { en: 'Categories', ar: 'التصنيفات' }, value: 'categories' },
                { label: { en: 'Brands', ar: 'العلامات التجارية' }, value: 'brands' },
                { label: { en: 'Units', ar: 'الوحدات' }, value: 'units' },
                { label: { en: 'Currencies', ar: 'العملات' }, value: 'currencies' },
                { label: { en: 'Media', ar: 'الوسائط' }, value: 'media' },
                { label: { en: 'Leads', ar: 'العملاء المحتملين' }, value: 'leads' },
                { label: { en: 'Activities', ar: 'الأنشطة' }, value: 'activities' },
                { label: { en: 'Tasks', ar: 'المهام' }, value: 'tasks' },
                { label: { en: 'Settings (Global)', ar: 'الإعدادات (العامة)' }, value: 'settings' },
              ],
              admin: { width: '40%' },
            },
            {
              name: 'actions',
              label: { en: 'Actions', ar: 'الإجراءات' },
              type: 'select',
              hasMany: true,
              required: true,
              options: [
                { label: { en: 'Create', ar: 'إنشاء' }, value: 'create' },
                { label: { en: 'Read', ar: 'قراءة' }, value: 'read' },
                { label: { en: 'Update', ar: 'تحديث' }, value: 'update' },
                { label: { en: 'Delete', ar: 'حذف' }, value: 'delete' },
              ],
              admin: { width: '60%' },
            },
          ],
        },
      ],
    },
  ],
}
