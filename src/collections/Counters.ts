import type { CollectionConfig } from 'payload'

export const Counters: CollectionConfig = {
  slug: 'counters',
  admin: {
    useAsTitle: 'slug',
    hidden: true, // Only for system use
  },
  access: {
    read: () => true, // System needs read
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'count',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
  ],
}
