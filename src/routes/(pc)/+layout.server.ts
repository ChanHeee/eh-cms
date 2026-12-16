import { redirect } from "@sveltejs/kit"
import type { LayoutServerLoad } from "../$types"
import { SelectList } from "$lib/models/SelectList"
import { getGroupList } from "$lib/utils"

export const load: LayoutServerLoad = async ({ url, fetch, locals }) => {
  if (url.pathname == "/") {
    throw redirect(303, "/seongdos")
  }

  const { allowedGroup, isGuest } = locals
  const selectList = isGuest ? null : await SelectList.findOne()

  return {
    path: url.pathname.split("/")[1],
    selectList: JSON.stringify(selectList),
    allowedGroup,
    isGuest: Boolean(isGuest),
    groupList: getGroupList(allowedGroup),
  }
}
