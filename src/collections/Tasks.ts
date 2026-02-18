import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Tasks: CollectionConfig = {
  slug: 'tasks',
  labels: {
    singular: { en: 'Task', ar: 'مهمة' },
    plural: { en: 'Tasks', ar: 'المهام' },
  },
  admin: {
    useAsTitle: 'task',
    defaultColumns: ['task', 'dueDate', 'status', 'client', 'lead'],
  },
  access: {
    create: checkPermission('tasks', 'create'),
    read: checkPermission('tasks', 'read'),
    update: checkPermission('tasks', 'update'),
    delete: checkPermission('tasks', 'delete'),
  },
  fields: [
    {
      name: 'task',
      label: { en: 'Task', ar: 'المهمة' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dueDate',
          label: { en: 'Due Date', ar: 'تاريخ الاستحقاق' },
          type: 'date',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'status',
          label: { en: 'Status', ar: 'الحالة' },
          type: 'select',
          defaultValue: 'pending',
          options: [
            { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
            { label: { en: 'In Progress', ar: 'جاري العمل' }, value: 'progress' },
            { label: { en: 'Completed', ar: 'مكتملة' }, value: 'completed' },
            { label: { en: 'Cancelled', ar: 'ملغاة' }, value: 'cancelled' },
          ],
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
      name: 'description',
      type: 'textarea',
      localized: true,
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
    },
  ],
}
