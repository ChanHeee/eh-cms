import type { GuestMember } from "$lib/interfaces"
import { isAllowGroup } from "$lib/utils"

export const guestListProjection = {
  _id: 0,
  name: 1,
  jikbun: 1,
  birth: 1,
  age: 1,
  phone: 1,
  group1: 1,
  group2: 1,
  address: 1,
} as const

export const guestDetailProjection = {
  ...guestListProjection,
  avatar: 1,
  gender: 1,
  singeup: 1,
  enrolled_at: 1,
} as const

export function canViewGuestMember(allowedGroup: string[], member: GuestMember) {
  return allowedGroup.every((group) => group === "게스트") ||
    isAllowGroup(allowedGroup, member.group1, member.group2)
}
