// @ts-nocheck
export async function listUsers() { return { status: "success", users: [], hasMore: false, nextCursor: null } }
export const NotionUser = { fromId: (id: string) => ({ id, getName: async () => ({ status: "success", name: null }), getAvatarUrl: async () => ({ status: "success", avatarUrl: null }) }) }
