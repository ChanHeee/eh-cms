import { getSeongdosSearchParams } from "$lib/utils"
import { redirect } from "@sveltejs/kit"
import type { PageServerLoad } from "./$types"

export const load: PageServerLoad = async ({ fetch, url, locals, parent }) => {
  const {
    name,
    phone,
    jikbun,
    singeup,
    gender,
    page,
    order,
    group1,
    group2,
    birthStart,
    birthEnd,
    showTeacher,
  } = (await parent()).searchParams

  const deleteMany = !locals.isGuest && (url.searchParams.get("deleteMany") || false)

  if (!Number.isInteger(page) || page < 1) {
    const url = `/seongdos${getSeongdosSearchParams({
      name,
      phone,
      jikbun,
      singeup,
      gender,
      order,
      page: 1,
      group1,
      group2,
      birthStart,
      birthEnd,
    })}`

    throw redirect(302, encodeURI(url))
  }

  let requestUrl = `/api/seongdos${getSeongdosSearchParams({
    name,
    phone,
    jikbun,
    singeup,
    gender,
    order,
    page,
    group1,
    group2,
    birthStart,
    birthEnd,
    excludeETC: group1 == "기타" ? false : name ? false : true,
    showTeacher,
  })}`

  const response = await fetch(requestUrl, {
    headers: {
      "content-type": "application/json",
    },
  })

  if (response.ok) {
    const { seongdos, page: seongdoPage } = await response.json()
    if (seongdoPage?.totalPage == 0) {
    } else if (seongdoPage.totalPage < page) {
      const url = `/seongdos${getSeongdosSearchParams({
        name,
        phone,
        jikbun,
        order,
        page: seongdoPage.totalPage,
        group1,
        group2,
        birthStart,
        birthEnd,
      })}`

      throw redirect(302, encodeURI(url))
    }

    let listName = ""
    if (!group1) {
      listName = "전체 성도"
    } else if (group1 == "장년부") {
      if (!group2) {
        listName = "장년부 성도"
      } else {
        listName = group2 + " 성도"
      }
    } else if (group1 == "청년부") {
      if (!group2) {
        listName = "청년부"
      } else {
        listName = group2
      }
      if (showTeacher) {
        listName = listName + " 교사"
      } else {
        listName = listName + " 성도"
      }
    } else if (group1 == "교회학교") {
      if (!group2) {
        listName = "교회학교"
      } else {
        listName = group2
      }
      if (showTeacher) {
        listName = listName + " 교사"
      } else {
        listName = listName + " 성도"
      }
    } else if (group1 == "교역자") {
      listName = "교역자"
    } else if (group1 == "기타") {
      if (!group2) {
        listName = "기타 성도"
      } else {
        listName = group2 + " 성도"
      }
    }

    return {
      seongdos,
      page: seongdoPage,
      deleteMany,
      listName,
    }
  }
}
