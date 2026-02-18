import type { Access, AccessResult } from 'payload'
import type { User, Role } from '../payload-types'

const permissionCache = new Map<string, { result: boolean | object; timestamp: number }>()
const GLOBAL_PERMISSION_CACHE_TTL = 60000 // 1 minute

export const checkPermission = (
  resource: string,
  action: 'create' | 'read' | 'update' | 'delete',
  options: { archivedSupport?: boolean } = {},
): Access => {
  return async ({ req: { user, payload } }): Promise<any> => {
    if (!user) return false

    // 1. Simple Cache Check
    const cacheKey = `${user.id}-${resource}-${action}`
    const now = Date.now()
    const cached = permissionCache.get(cacheKey)
    if (cached && now - cached.timestamp < GLOBAL_PERMISSION_CACHE_TTL) {
      return cached.result as any
    }

    // 2. Fetch user with role populated
    const fullUser = (await payload.findByID({
      collection: 'users',
      id: user.id,
      depth: 1, // Only need Role object to check name
    })) as any // Use any to avoid deep type issues with nested Role

    if (!fullUser || !fullUser.role) return false

    // 3. Super Admin Bypass (if Role name is Admin or Super Admin)
    const role = fullUser.role
    if (typeof role === 'object' && (role.name === 'Admin' || role.name === 'Super Admin')) {
      permissionCache.set(cacheKey, { result: true, timestamp: now })
      return true
    }

    const permissions = role.permissions || []
    const hasPermission = Boolean(
      permissions.find((p: any) => p.resource === resource && p.actions.includes(action)),
    )

    let finalResult: boolean | object = hasPermission

    if (hasPermission && action === 'read' && options.archivedSupport) {
      finalResult = {
        isArchived: {
          not_equals: true,
        },
      }
    }

    // 4. Update Cache with the final result (boolean or filter object)
    permissionCache.set(cacheKey, { result: finalResult, timestamp: now })

    return finalResult as any
  }
}

export const checkGlobalPermission = (resource: string, action: 'read' | 'update'): Access => {
  return async ({ req: { user, payload } }): Promise<any> => {
    if (!user) return false

    // 1. Simple Cache Check
    const cacheKey = `${user.id}-${resource}-${action}`
    const now = Date.now()
    const cached = permissionCache.get(cacheKey)
    if (cached && now - cached.timestamp < GLOBAL_PERMISSION_CACHE_TTL) {
      return cached.result
    }

    // 2. Fetch user with role populated
    const fullUser = (await payload.findByID({
      collection: 'users',
      id: user.id,
      depth: 1,
    })) as any

    if (!fullUser || !fullUser.role) return false

    // 3. Super Admin Bypass
    const role = fullUser.role
    if (typeof role === 'object' && (role.name === 'Admin' || role.name === 'Super Admin')) {
      permissionCache.set(cacheKey, { result: true, timestamp: now })
      return true
    }

    const permissions = role.permissions || []
    const hasPermission = Boolean(
      permissions.find((p: any) => p.resource === resource && p.actions.includes(action)),
    )

    // 4. Update Cache
    permissionCache.set(cacheKey, { result: hasPermission, timestamp: now })

    return hasPermission
  }
}
