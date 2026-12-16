import type { GuestMember } from "$lib/interfaces"
import { canViewGuestMember, guestDetailProjection } from "$lib/server/guest-members"
import { Seongdo } from "$lib/models/Seongdo"
import { json, type RequestHandler } from "@sveltejs/kit"

export const GET: RequestHandler = async ({ params, url, locals }) => {
  const name = params.name
  const birth = url.searchParams.get("birth")

  if (locals.isGuest) {
    const member = await Seongdo.findOne({ name, birth }, guestDetailProjection).lean<GuestMember>()
    const seongdo = member && canViewGuestMember(locals.allowedGroup, member) ? member : null
    return json({ seongdo })
  }

  const seongdo = await Seongdo.findOne({ name, birth })
  const senogdoValue = {
    _id: seongdo?._id,
    name: seongdo?.name,
    avatar: seongdo?.avatar,
    birth: seongdo?.birth,
    gender: seongdo?.gender,
    phone: seongdo?.phone,
    age: seongdo?.age,
    jikbun: seongdo?.jikbun,
    singeup: seongdo?.singeup,
    singeupDate: seongdo?.singeupDate,
    group1: seongdo?.group1,
    group2: seongdo?.group2,
    address: seongdo?.address,
    addressHistory: seongdo?.addressHistory,
    remarks: seongdo?.remarks,
    enrolled_at: seongdo?.enrolled_at,
    services: seongdo?.services,
  }
  let { services, ...rest } = senogdoValue

  services = seongdo?.services.sort((a, b) =>
    b.endYear - a.endYear > 0 ? -1 : b.endYear - a.endYear == 0 ? -1 : 1
  )
  services = seongdo?.services.sort((a, b) => {
    const aEndYear = a.endYear == null ? 10000000 : a.endYear
    const bEndYear = b.endYear == null ? 10000000 : b.endYear

    const aValue = a.startYear * 1000 + aEndYear
    const bValue = b.startYear * 1000 + bEndYear
    if (bValue - aValue >= 0) {
      return 1
    } else {
      return -1
    }
  })

  return json({
    seongdo:
      Object.values({ services, ...rest }).filter((i) => i != undefined)
        .length == 0
        ? null
        : { services, ...rest },
  })
}
