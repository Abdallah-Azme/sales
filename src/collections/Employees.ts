import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Employees: CollectionConfig = {
  slug: 'employees',
  labels: {
    singular: { en: 'Employee', ar: 'موظف' },
    plural: { en: 'Employees', ar: 'الموظفين' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'jobTitle', 'salary', 'phone'],
  },
  access: {
    create: checkPermission('employees', 'create'),
    read: checkPermission('employees', 'read'),
    update: checkPermission('employees', 'update'),
    delete: checkPermission('employees', 'delete'),
  },
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      required: true,
    },
    {
      name: 'nationalId',
      label: { en: 'National ID', ar: 'الرقم القومي' },
      type: 'text',
      required: true,
      unique: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'jobTitle',
          label: { en: 'Job Title', ar: 'المسمى الوظيفي' },
          type: 'text',
          localized: true,
          admin: { width: '50%' },
        },
        {
          name: 'baseSalary',
          label: { en: 'Base Salary', ar: 'الراتب الأساسي' },
          type: 'number',
          admin: { width: '50%' },
          required: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'phone',
          label: { en: 'Phone', ar: 'الهاتف' },
          type: 'text',
          admin: { width: '50%' },
        },
        {
          name: 'email',
          label: { en: 'Email', ar: 'البريد الإلكتروني' },
          type: 'email',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'hireDate',
      label: { en: 'Hire Date', ar: 'تاريخ التعيين' },
      type: 'date',
    },
    {
      name: 'bonuses',
      label: { en: 'Bonuses & Incentives', ar: 'مكافآت وحوافز' },
      type: 'array',
      fields: [
        {
          name: 'amount',
          label: { en: 'Amount', ar: 'المبلغ' },
          type: 'number',
          required: true,
        },
        {
          name: 'reason',
          label: { en: 'Reason', ar: 'السبب' },
          type: 'text',
          localized: true,
        },
        {
          name: 'date',
          label: { en: 'Date', ar: 'التاريخ' },
          type: 'date',
          defaultValue: () => new Date(),
        },
      ],
    },
    {
      name: 'deductions',
      label: { en: 'Deductions & Penalties', ar: 'خصومات وجزاءات' },
      type: 'array',
      fields: [
        {
          name: 'amount',
          label: { en: 'Amount', ar: 'المبلغ' },
          type: 'number',
          required: true,
        },
        {
          name: 'reason',
          label: { en: 'Reason', ar: 'السبب' },
          type: 'text',
          localized: true,
        },
        {
          name: 'date',
          label: { en: 'Date', ar: 'التاريخ' },
          type: 'date',
          defaultValue: () => new Date(),
        },
      ],
    },
    {
      name: 'userAccount',
      label: { en: 'User Account', ar: 'حساب المستخدم' },
      type: 'relationship',
      relationTo: 'users',
      admin: {
        description: {
          en: 'Link this employee to their system user account if applicable.',
          ar: 'اربط هذا الموظف بحساب المستخدم الخاص به إذا وجد.',
        },
      },
    },
  ],
}
