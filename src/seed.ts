import configPromise from './payload.config'
import { getPayload } from 'payload'
import 'dotenv/config'
import type { Role } from './payload-types'

const collections = [
  'users',
  'media',
  'categories',
  'units',
  'repositories',
  'products',
  'clients',
  'invoices',
  'suppliers',
  'inventory-activities',
  'leads',
  'activities',
  'tasks',
  'discounts',
  'currencies',
  'brands',
  'employees',
  'expenses',
  'quotes',
  'purchase-orders',
  'roles',
  'settings',
] as const

const actions: ('create' | 'read' | 'update' | 'delete')[] = ['create', 'read', 'update', 'delete']

const seed = async () => {
  try {
    const payload = await getPayload({ config: configPromise })

    console.log('Seeding database...')

    // 1. Create Super Admin Role
    const roles = await payload.find({
      collection: 'roles',
      where: {
        name: {
          equals: 'Super Admin',
        },
      },
    })

    let superAdminRole: Role
    if (roles.totalDocs > 0) {
      console.log('Super Admin role already exists. Updating permissions...')
      // @ts-ignore
      superAdminRole = (await payload.update({
        collection: 'roles',
        id: roles.docs[0].id,
        data: {
          permissions: collections.map((col) => ({
            resource: col,
            actions: actions,
          })),
        },
      })) as Role
    } else {
      console.log('Creating Super Admin role...')
      // @ts-ignore
      superAdminRole = (await payload.create({
        collection: 'roles',
        data: {
          name: 'Super Admin',
          permissions: collections.map((col) => ({
            resource: col,
            actions: actions,
          })),
        },
      })) as Role
    }

    // 2. Assign Role to First User
    const users = await payload.find({
      collection: 'users',
      limit: 1,
    })

    if (users.totalDocs > 0) {
      const firstUser = users.docs[0]
      if (!firstUser.role) {
        console.log(`Assigning Super Admin role to user ${firstUser.email}...`)
        await payload.update({
          collection: 'users',
          id: firstUser.id,
          data: {
            role: superAdminRole.id,
          },
        })
        console.log('Role assigned successfully.')
      } else {
        console.log(`User ${firstUser.email} already has a role.`)
      }
    } else {
      console.log('No users found. Creating default admin user...')
      // Optional: Create a default user if none exist.
      // But usually this script is run after create-first-user if that failed to assign role.
      // Or we can create one now.
      await payload.create({
        collection: 'users',
        data: {
          name: 'Admin',
          email: 'admin@example.com',
          password: 'password', // They should change this!
          role: superAdminRole.id,
        },
      })
      console.log('Created admin@example.com with password "password"')
    }

    console.log('Seeding complete.')
    process.exit(0)
  } catch (error) {
    console.error('Error seeding database:', error)
    process.exit(1)
  }
}

seed()
