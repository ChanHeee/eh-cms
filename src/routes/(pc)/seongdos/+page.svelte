<script lang="ts">
  import TableForDelete from "./TableForDelete.svelte"
  import Table from "./Table.svelte"
  import type {
    IGroup,
    IPage,
    ISeongdo,
    ISeongdoSearchParams,
  } from "$lib/interfaces"
  import { utils, writeFile } from "xlsx"
  import {
    ChevronDown,
    ChevronUp,
    DocumentExport,
    Close,
    OverflowMenuHorizontal,
    Renew,
    Search,
    TrashCan,
    UserFollow,
    UserMultiple,
    View,
  } from "carbon-icons-svelte"
  import { goto } from "$app/navigation"
  import {
    getGroupItem,
    getGroupString,
    getSearchParams,
    getSeongdosSearchParams,
  } from "$lib/utils"
  import toast from "svelte-french-toast"
  import { SeongdoDeleteIdsStore } from "$lib/store"

  export let data: {
    seongdos: ISeongdo[]
    page: IPage
    isGuest: boolean
    allowedGroup: string[]
    deleteMany: boolean
    groupList: any
    searchParams: ISeongdoSearchParams
    groupTree: IGroup
    listName: string
    // stuWithFamilyCount: number
  }

  $: seongdos = data.seongdos

  $: page = data.page
  $: requestParams = page.requestParams

  $: searchParams = data.searchParams

  $: name = searchParams.name
  $: phone = searchParams.phone
  $: jikbunArray = searchParams.jikbun ?? []
  $: birthStart = searchParams.birthStart
  $: birthEnd = searchParams.birthEnd

  $: allowedGroup = data.allowedGroup
  $: groupItem = getGroupItem(
    page.requestParams.group1 as string,
    page.requestParams.group2 as string
  )
  $: group1 = groupItem.group1
  $: group2 = groupItem.group2
  $: group2Add = groupItem.group2Add ?? ""
  $: groupList = data.groupList

  $: deleteMany = data.deleteMany
  $: ids = $SeongdoDeleteIdsStore

  $: groupTree = data.groupTree
  $: listName = data.listName

  // $: stuWithFamilyCount = data.stuWithFamilyCount

  $: isSearchModalHidden = true
  $: isExportModalHidden = true
  $: exportFieldList = ["이름"]

  const searchHandler = () => {
    if (phone) {
      name = ""
    }
    const params = getSearchParams({
      page: 1,
      name,
      phone,
      jikbun: jikbunArray,
      birthStart,
      birthEnd,
      group1,
      group2: group2Add ? group2 + "," + group2Add : group2,
    })

    const url = params ? `/seongdos${params}` : "/seongdos"
    goto(url)
  }

  const deleteHandler = async (ids: string[]) => {
    const response = await fetch("/api/seongdos", {
      method: "DELETE",
      body: JSON.stringify({
        ids,
      }),
      headers: {
        "content-type": "application/json",
      },
    })
    if (response.ok) {
      toast.success("삭제되었습니다.")
      ids = []
      history.back()
    }
  }

  const exportHandler = async () => {
    const { take, ...rest } = requestParams

    let seongdos
    let response = await await fetch(
      `/api/seongdos${getSearchParams({ ...rest, excludeETC: "true", take: 10000 })}`,
      {
        method: "GET",
        headers: {
          "content-type": "application/json",
        },
      }
    )
    if (response.ok) {
      seongdos = (await response.json()).seongdos
    }

    let seongdosForSheet
    seongdosForSheet = await Promise.all(
      seongdos.map(async (item) => {
        const result = {}

        if (exportFieldList.includes("이름")) {
          result["이름"] = item.name
        }
        if (exportFieldList.includes("성별")) {
          result["성별"] = item.gender
        }
        if (exportFieldList.includes("등록일자")) {
          result["등록일자"] = item.enrolled_at
        }
        if (exportFieldList.includes("생년월일")) {
          result["생년월일"] = item.birth
        }
        if (exportFieldList.includes("나이")) {
          result["나이"] = item.age
        }
        if (exportFieldList.includes("직분")) {
          result["직분"] = item.jikbun
        }
        if (exportFieldList.includes("신급")) {
          result["신급"] = item.singeup
        }
        if (exportFieldList.includes("휴대전화")) {
          result["휴대전화"] = item.phone
        }
        if (exportFieldList.includes("소속")) {
          result["소속1"] = item.group1
          result["소속2"] = item.group2
        }
        if (exportFieldList.includes("주소")) {
          result["주소"] = item.address
        }
        if (exportFieldList.includes("가족관계")) {
          let response = await fetch(`/api/families?seongdoId=${item._id}`, {
            method: "GET",
            headers: {
              "content-type": "application/json",
            },
          })

          let family
          if (response.ok) {
            family = (await response.json()).family
          }

          result["가족관계"] = family?.members
            ?.map((member) => {
              if (member?.isSeongdo) {
                return `${member?.classification}:${member?.seongdo?.name}`
              } else {
                return `${member?.classification}:${member?.name}`
              }
            })
            .toString(", ")
        }
        return result
      })
    )

    const worksheet = utils.json_to_sheet(seongdosForSheet)
    const workbook = utils.book_new()
    utils.book_append_sheet(workbook, worksheet)
    writeFile(
      workbook,
      `성도목록_${new Date()
        .toISOString()
        .substring(0, 10)}${getSearchParams({ ...rest })}.xlsx`
    )
  }
</script>

<div
  id="content"
  class="flex flex-col px-6 sm:px-16 pb-15 flex w-full bg-white overflow-scroll"
>
  <div class="flex md:hidden gap-2 mt-8">
    <div class="flex flex-none items-center mx-auto">
      <button
        class="bg-[#B0B1B0] p-2 border-y border-r border-gray-300"
        on:click={() => {
          name = ""
          goto("/seongdos")
        }}
      >
        <Renew size={20} class="text-gray-600" />
      </button>
    </div>
    <form class="flex w-full items-center mx-auto">
      <input
        id="name"
        type="text"
        value={name || phone}
        on:focus={() => {
          name = ""
          phone = ""
        }}
        on:input={(e) => {
          name = e.target.value
          phone = Number(name) ? name : ""
        }}
        class="w-full bg-gray-50 border-y border-l border-gray-300 text-gray-900 text-sm focus:outline-0 p-2"
        placeholder="이름 or 전화번호"
      />
      <button
        class="bg-[#B0B1B0] p-2 border-y border-r border-gray-300"
        on:click|preventDefault={searchHandler}
        ><Search size={20} class="text-gray-600" />
      </button>
    </form>
    <div class="flex flex-none items-center mx-auto">
      <button
        class="bg-[#B0B1B0] p-2 border-y border-r border-gray-300"
        on:click={() => {
          isSearchModalHidden = !isSearchModalHidden
        }}
      >
        <OverflowMenuHorizontal size={20} class="text-gray-600" />
      </button>
    </div>
  </div>

  <div class="flex flex-col mb-3">
    <div
      class=" bg-white pt-8 bg-white sticky top-0 flex w-full justify-between pb-2"
    >
      <div class="flex items-center">
        <p class="text-lg font-medium mr-1">{`${listName} 목록`}</p>
        <p class="text-lg">
          <!-- {listName == "전체 성도"
            ? `(${page?.totalSize + stuWithFamilyCount}명)`
            : `(${page?.totalSize}명)`} -->
          {`(${page?.totalSize}명)`}
        </p>
      </div>
      {#if !data.isGuest}
        <div class="rounded flex ml-auto gap-2">
          {#if (group1 == "청년부" || group1 == "교회학교") && group2 != "늘푸른부" && group2 != "은혜브릿지"}
            {#if searchParams.showTeacher}
              <button
                class="flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
                on:click={() => {
                  goto(
                    `/seongdos${getSeongdosSearchParams({ group1, group2 })}`
                  )
                }}
              >
                <View scale={16} />
                <span>학생 보기</span>
              </button>
            {:else}
              <button
                class="flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
                on:click={() => {
                  goto(
                    `/seongdos${getSeongdosSearchParams({ group1, group2, showTeacher: true })}`
                  )
                }}
              >
                <View scale={16} />
                <span>교사 보기</span>
              </button>
            {/if}
          {/if}
          <button
            class="hidden md:flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#237334]"
            on:click={() => {
              isExportModalHidden = false
            }}
          >
            <DocumentExport scale={16} />
            <span>엑셀로 내보내기</span>
          </button>

          {#if deleteMany}
            <button
              class="flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
              on:click={async () => {
                if (ids.length == 0) {
                  toast.error("선택된 성도가 없습니다.")
                } else if (
                  !confirm(
                    `선택된 ${ids.length}명의 성도 정보를 삭제하시겠습니까?`
                  )
                ) {
                  return false
                } else {
                  await deleteHandler(ids)
                }
              }}
            >
              <TrashCan scale={16} />
              <span>삭제</span>
            </button>

            <button
              type="button"
              class="flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-xs px-2 py-[0.335rem] border-gray-300 border"
              on:click={async () => {
                goto("/seongdos")
              }}
            >
              <span class="flex items-center">
                <Close class="text-[#F46055]" />
                <p>닫기</p>
              </span>
            </button>
          {:else}
            <button
              class="flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
              on:click={() => {
                goto("/seongdos/add")
              }}
            >
              <UserFollow scale={16} />
              <span>등록</span>
            </button>

            <button
              class="hidden md:flex h-[2rem] max-h-[2rem] items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
              on:click={() => {
                goto("/seongdos/addMany")
              }}
            >
              <UserMultiple scale={16} />
              <span>여러명 등록</span>
            </button>
            <!-- <button
            type="button"
            class="flex items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
            on:click={() => {
              goto("/seongdos?deleteMany=true")
            }}
          >
            <TrashCan scale={16} />
            <span>여러명 삭제</span>
          </button> -->
          {/if}
        </div>
      {/if}
    </div>
    {#if deleteMany}
      <TableForDelete {seongdos} {page} {allowedGroup} />
    {:else}
      <Table {seongdos} {page} isGuest={data.isGuest} />
    {/if}
  </div>
</div>

<div
  class="relative z-10 h-full"
  class:hidden={isSearchModalHidden}
  aria-labelledby="modal-title"
  role="dialog"
  aria-modal="true"
>
  <div class="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity" />
  <div class="w-full fixed inset-0 z-10 w-screen">
    <div
      class="h-full flex min-h-full items-end justify-center p-4 text-center items-center"
    >
      <div
        class="sm:h-2/3 h-3/4 sm:max-md:w-2/3 md:w-1/3 w-full relative transform rounded-md bg-white shadow-xl transition-all"
      >
        <div
          class="overflow-scroll h-full min-h-[calc(100%-55px)] bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4"
        >
          <h1 class="text-left text-lg font-medium mb-2">성도 검색</h1>
          <!-- 소속 검색 -->
          <div class="flex w-full items-center mx-auto text-sm mb-4">
            <div
              class="flex w-full bg-gray-50 border-y border-x border-gray-300 focus:outline-0"
            >
              <div class="flex flex-col w-full">
                <input
                  type="checkbox"
                  id="dropdownForGroup"
                  class="group-input hidden"
                  checked
                  on:change={(e) => {
                    if (e.target.checked) {
                      document
                        .getElementById("group-dropdown")
                        ?.classList.remove("hidden")

                      document
                        .getElementById("group-down")
                        ?.classList.add("hidden")
                      document
                        .getElementById("group-up")
                        ?.classList.remove("hidden")
                    } else {
                      const checkboxes = document.querySelectorAll(
                        "#group-dropdown input"
                      )
                      document
                        .getElementById("group-dropdown")
                        ?.classList.add("hidden")
                      document
                        .getElementById("group-down")
                        ?.classList.remove("hidden")
                      document
                        .getElementById("group-up")
                        ?.classList.add("hidden")
                      checkboxes.forEach((checkbox) => {
                        checkbox.checked = false
                      })
                    }
                  }}
                />
                <label
                  class="flex w-full justify-between p-2"
                  for="dropdownForGroup"
                >
                  <p class="select-none text-gray-400">소속</p>
                  <ChevronDown id="group-down" class="hidden cursor-pointer" />
                  <ChevronUp id="group-up" class="cursor-pointer" />
                </label>

                <div
                  id="group-dropdown"
                  class="flex justify-between text-gray-600 border-t border-gray-300 focus:outline-0 px-5 gap-3"
                >
                  <select
                    id="group1"
                    value={group1}
                    on:change={() => {
                      group1 = document.querySelector(
                        "#group1 > option:checked"
                      ).value
                      group2 = ""
                    }}
                    class="flex w-[50%] bg-gray-50 text-gray-600 text-sm focus:outline-0 py-2"
                  >
                    <option value="none" class="hidden" />
                    {#each Object.keys(groupList) as group1}
                      <option value={group1}>{group1}</option>
                    {/each}
                  </select>
                  <div class="border-l border-gray-300" />

                  <select
                    id="group2"
                    value={group2}
                    required
                    on:change={() => {
                      group2 = document.querySelector("#group2").value
                      group2Add = ""
                    }}
                    class="flex w-[50%] bg-gray-50 text-gray-600 text-sm focus:outline-0 py-2"
                  >
                    <option value="none" class="hidden" />
                    {#if group1 == "장년부" && groupList["장년부"]}
                      {#each groupList["장년부"] as item}
                        <option value={item}>{item}</option>
                      {/each}
                    {:else if group1 == "청년부" && groupList["청년부"]}
                      {#each groupList["청년부"] as item}
                        <option value={item}>{item}</option>
                      {/each}
                    {:else if group1 == "교회학교" && groupList["교회학교"]}
                      {#each groupList["교회학교"] as item}
                        <option value={item}>{item}</option>
                      {/each}
                    {/if}
                  </select>
                  <div
                    class="border-l border-gray-300"
                    class:hidden={group1 == "장년부" && group2 != ""
                      ? false
                      : true}
                  />
                  <select
                    id="group2Add"
                    value={group2Add}
                    required
                    on:change={() => {
                      group2Add = document.querySelector("#group2Add").value
                    }}
                    class="flex bg-gray-50 text-gray-600 text-sm focus:outline-0 py-2"
                    class:hidden={group1 == "장년부" && group2 != ""
                      ? false
                      : true}
                  >
                    <option value="none" class="hidden" />
                    <option value="1구역">1구역</option>
                    <option value="2구역">2구역</option>
                    <option value="3구역">3구역</option>
                    <option value="4구역">4구역</option>
                    <option value="5구역">5구역</option>
                    <option value="6구역">6구역</option>
                    <option value="7구역">7구역</option>
                    <option value="8구역">8구역</option>
                    <option value="9구역">9구역</option>
                    <option value="10구역">10구역</option>
                    <option value="11구역">11구역</option>
                    <option value="12구역">12구역</option>
                    <option value="13구역">13구역</option>
                    <option value="14구역">14구역</option>
                    <option value="15구역">15구역</option>
                    <option value="16구역">16구역</option>
                    <option value="17구역">17구역</option>
                    <option value="18구역">18구역</option>
                    <option value="19구역">19구역</option>
                    <option value="20구역">20구역</option>
                    <option value="21구역">21구역</option>
                    <option value="22구역">22구역</option>
                    <option value="23구역">23구역</option>
                    <option value="24구역">24구역</option>
                    <option value="25구역">25구역</option>
                    <option value="26구역">26구역</option>
                    <option value="27구역">27구역</option>
                    <option value="28구역">28구역</option>
                    <option value="29구역">29구역</option>
                    <option value="30구역">30구역</option>
                    <option value="청년">청년</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <!-- 직분 검색 -->
          <!-- <div class="flex flex-col w-full justify-center items-center mb-4">
            <div class="flex w-full items-center mx-auto">
              <div
                class="flex w-full bg-gray-50 border-y border-x border-gray-300 focus:outline-0"
              >
                <div class="flex flex-col w-full">
                  <input
                    type="checkbox"
                    id="dropdownM"
                    checked
                    class="jikbunM-input hidden"
                    on:change={(e) => {
                      if (e.target.checked) {
                        document
                          .getElementById("jikbunM-dropdown")
                          ?.classList.remove("hidden")

                        document
                          .getElementById("jikbunM-down")
                          ?.classList.add("hidden")
                        document
                          .getElementById("jikbunM-up")
                          ?.classList.remove("hidden")
                      } else {
                        const checkboxes = document.querySelectorAll(
                          "#jikbunM-dropdown input"
                        )
                        document
                          .getElementById("jikbunM-dropdown")
                          ?.classList.add("hidden")
                        document
                          .getElementById("jikbunM-down")
                          ?.classList.remove("hidden")
                        document
                          .getElementById("jikbunM-up")
                          ?.classList.add("hidden")
                        checkboxes.forEach((checkbox) => {
                          checkbox.checked = false
                        })
                      }
                    }}
                  />
                  <label
                    class="flex w-full justify-between p-2"
                    for="dropdownM"
                  >
                    <p class="text-gray-400 text-sm select-none">직분</p>
                    <ChevronDown
                      id="jikbunM-down"
                      class="hidden cursor-pointer"
                    />
                    <ChevronUp id="jikbunM-up" class="cursor-pointer" />
                  </label>

                  <div
                    id="jikbunM-dropdown"
                    class="grid grid-cols-2 gap-[5px] border-t border-gray-300 focus:outline-0 px-3 py-2"
                  >
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="aM"
                        checked={jikbunArray.find(
                          (element) => element == "장로"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#aM").checked) {
                            jikbunArray = [...jikbunArray, "장로"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "장로"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="aM">장로</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="bM"
                        checked={jikbunArray.find(
                          (element) => element == "안수집사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#bM").checked) {
                            jikbunArray = [...jikbunArray, "안수집사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "안수집사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="bM">안수집사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="cM"
                        checked={jikbunArray.find(
                          (element) => element == "권사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#cM").checked) {
                            jikbunArray = [...jikbunArray, "권사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "권사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="cM">권사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="dM"
                        checked={jikbunArray.find(
                          (element) => element == "은퇴권사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#dM").checked) {
                            jikbunArray = [...jikbunArray, "은퇴권사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "은퇴권사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="dM">은퇴권사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="eM"
                        checked={jikbunArray.find(
                          (element) => element == "무임권사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#eM").checked) {
                            jikbunArray = [...jikbunArray, "무임권사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "무임권사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="eM">무임권사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="fM"
                        checked={jikbunArray.find(
                          (element) => element == "무임은퇴권사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#fM").checked) {
                            jikbunArray = [...jikbunArray, "무임은퇴권사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "무임은퇴권사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="fM">무임은퇴권사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="gM"
                        checked={jikbunArray.find(
                          (element) => element == "서리집사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#gM").checked) {
                            jikbunArray = [...jikbunArray, "서리집사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "서리집사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="gM">서리집사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="hM"
                        checked={jikbunArray.find(
                          (element) => element == "은퇴집사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#hM").checked) {
                            jikbunArray = [...jikbunArray, "은퇴집사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "은퇴집사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="hM">은퇴집사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="iM"
                        checked={jikbunArray.find(
                          (element) => element == "무임집사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#iM").checked) {
                            jikbunArray = [...jikbunArray, "무임집사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "무임집사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="iM">무임집사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="jM"
                        checked={jikbunArray.find(
                          (element) => element == "무임은퇴집사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#jM").checked) {
                            jikbunArray = [...jikbunArray, "무임은퇴집사"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "무임은퇴집사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="jM">무임은퇴집사</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="kM"
                        checked={jikbunArray.find(
                          (element) => element == "권찰"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#kM").checked) {
                            jikbunArray = [...jikbunArray, "권찰"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "권찰"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="kM">권찰</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="lM"
                        checked={jikbunArray.find(
                          (element) => element == "성도"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#lM").checked) {
                            jikbunArray = [...jikbunArray, "성도"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "성도"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="lM">성도</label>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div> -->

          <!-- 직분 검색 -->
          <div class="flex flex-col w-full justify-center items-center mb-4">
            <div class="flex w-full items-center mx-auto">
              <div
                class="flex w-full bg-gray-50 border-y border-x border-gray-300 focus:outline-0"
              >
                <div class="flex flex-col w-full">
                  <input
                    type="checkbox"
                    id="dropdown"
                    checked
                    class="jikbun-input hidden"
                    on:change={(e) => {
                      if (e.target.checked) {
                        document
                          .getElementById("jikbun-dropdown")
                          ?.classList.remove("hidden")

                        document
                          .getElementById("jikbun-down")
                          ?.classList.add("hidden")
                        document
                          .getElementById("jikbun-up")
                          ?.classList.remove("hidden")
                      } else {
                        const checkboxes = document.querySelectorAll(
                          "#jikbun-dropdown input"
                        )
                        document
                          .getElementById("jikbun-dropdown")
                          ?.classList.add("hidden")
                        document
                          .getElementById("jikbun-down")
                          ?.classList.remove("hidden")
                        document
                          .getElementById("jikbun-up")
                          ?.classList.add("hidden")
                        checkboxes.forEach((checkbox) => {
                          checkbox.checked = false
                        })
                      }
                    }}
                  />
                  <label class="flex w-full justify-between p-2" for="dropdown">
                    <p class="text-gray-400 text-sm select-none">직분</p>
                    <ChevronDown
                      id="jikbun-down"
                      class="hidden cursor-pointer"
                    />
                    <ChevronUp id="jikbun-up" class="cursor-pointer" />
                  </label>

                  <div
                    id="jikbun-dropdown"
                    class="grid grid-cols-2 gap-[5px] border-t border-gray-300 focus:outline-0 px-3 py-2"
                  >
                    <!-- 장로 checkbox -->
                    <button
                      class="relative flex items-center text-gray-600 text-sm gap-2 px-3"
                      on:mouseover={() => {
                        // document
                        //   .querySelector("#jangro-tooltip")
                        //   ?.classList.remove("hidden")
                        // console.log("over")
                      }}
                      on:click={() => {
                        document
                          .querySelector("#jangro-tooltip")
                          ?.classList.add("hidden")
                        console.log("click")
                      }}
                      on:mouseout={() => {
                        console.log("out")
                        document
                          .querySelector("#jangro-tooltip")
                          ?.classList.add("hidden")
                      }}
                      on:focus={null}
                      on:blur={null}
                    >
                      <input
                        type="checkbox"
                        id="a"
                        checked={jikbunArray.find(
                          (element) => element == "장로"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#a").checked) {
                            document.querySelector("#a1").checked = false
                            document.querySelector("#a2").checked = false
                            document.querySelector("#a3").checked = false
                            document.querySelector("#a4").checked = false
                            document.querySelector("#a5").checked = false
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => !value.includes("장로")
                              ),
                              "장로",
                            ]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "장로"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="a">장로</label>
                      <div
                        id="jangro-tooltip"
                        class="hidden flex flex-col gap-2 absolute left-16 top-1/2 z-20 ml-3 -translate-y-1/2 border border-gray-300 whitespace-nowrap rounded-md bg-white py-3 px-4 text-xs text-gray-800 font-medium transition-opacity duration-300 shadow-[-12px_0px_30px_-4px_rgba(16,24,40,0.08)]"
                        role="tooltip"
                      >
                        <span
                          class="absolute -left-1.5 top-1/2 -z-10 h-3 w-3 border-gray-300 border-b border-l -translate-y-1/2 rotate-45 bg-white"
                        ></span>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="a1"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "시무장로"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#a1").checked) {
                                document.querySelector("#a").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장로"
                                  ),
                                  "시무장로",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "시무장로"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="a1">시무장로</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="a2"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임장로"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#a2").checked) {
                                document.querySelector("#a").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장로"
                                  ),
                                  "무임장로",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임장로"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="a2">무임장로</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="a3"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "협동장로"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#a3").checked) {
                                document.querySelector("#a").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장로"
                                  ),
                                  "협동장로",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "협동장로"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="a3">협동장로</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="a4"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "은퇴장로"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#a4").checked) {
                                document.querySelector("#a").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장로"
                                  ),
                                  "은퇴장로",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "은퇴장로"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="a4">은퇴장로</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="a5"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임은퇴장로"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#a5").checked) {
                                document.querySelector("#a").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장로"
                                  ),
                                  "무임은퇴장로",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임은퇴장로"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="a5">무임은퇴장로</label>
                        </div>
                      </div>
                    </button>

                    <!-- 권사 checkbox -->
                    <button
                      class="relative flex items-center text-gray-600 text-sm gap-2 px-3"
                      on:mouseover={() => {
                        document
                          .querySelector("#gwonsa-tooltip")
                          ?.classList.remove("hidden")
                      }}
                      on:mouseleave={() => {
                        document
                          .querySelector("#gwonsa-tooltip")
                          ?.classList.add("hidden")
                      }}
                      on:focus={null}
                    >
                      <input
                        type="checkbox"
                        id="b"
                        checked={jikbunArray.find(
                          (element) => element == "권사"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#b").checked) {
                            document.querySelector("#b1").checked = false
                            document.querySelector("#b2").checked = false
                            document.querySelector("#b3").checked = false
                            document.querySelector("#b4").checked = false
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => !value.includes("권사")
                              ),
                              "권사",
                            ]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "권사"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="b">권사</label>
                      <div
                        id="gwonsa-tooltip"
                        class="hidden flex flex-col gap-2 absolute left-16 top-1/2 z-20 ml-3 -translate-y-1/2 border border-gray-300 whitespace-nowrap rounded-md bg-white py-3 px-4 text-xs text-gray-800 font-medium transition-opacity duration-300 shadow-[-12px_0px_30px_-4px_rgba(16,24,40,0.08)]"
                        role="tooltip"
                      >
                        <span
                          class="absolute -left-1.5 top-1/2 -z-10 h-3 w-3 border-gray-300 border-b border-l -translate-y-1/2 rotate-45 bg-white"
                        ></span>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="b1"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "시무권사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#b1").checked) {
                                document.querySelector("#b").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "권사"
                                  ),
                                  "시무권사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "시무권사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="b1">시무권사</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="b2"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임권사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#b2").checked) {
                                document.querySelector("#b").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "권사"
                                  ),
                                  "무임권사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임권사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="b2">무임권사</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="b3"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "은퇴권사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#b3").checked) {
                                document.querySelector("#b").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "권사"
                                  ),
                                  "은퇴권사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "은퇴권사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="b3">은퇴권사</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="b4"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임은퇴권사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#b4").checked) {
                                document.querySelector("#b").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "권사"
                                  ),
                                  "무임은퇴권사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임은퇴권사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="b4">무임은퇴권사</label>
                        </div>
                      </div>
                    </button>

                    <!-- 안수집사 checkbox -->
                    <button
                      class="relative flex items-center text-gray-600 text-sm gap-2 px-3"
                      on:mouseover={() => {
                        document
                          .querySelector("#janglip-tooltip")
                          ?.classList.remove("hidden")
                      }}
                      on:mouseleave={() => {
                        document
                          .querySelector("#janglip-tooltip")
                          ?.classList.add("hidden")
                      }}
                      on:focus={null}
                    >
                      <input
                        type="checkbox"
                        id="c"
                        checked={jikbunArray.find(
                          (element) => element == "장립집사all"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#c").checked) {
                            document.querySelector("#c1").checked = false
                            document.querySelector("#c2").checked = false
                            document.querySelector("#c3").checked = false
                            document.querySelector("#c4").checked = false

                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => !value.includes("장립집사")
                              ),
                              "장립집사all",
                            ]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "장립집사all"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="c">장립집사</label>
                      <div
                        id="janglip-tooltip"
                        class="hidden flex flex-col gap-2 absolute left-16 top-1/2 z-20 ml-3 -translate-y-1/2 border border-gray-300 whitespace-nowrap rounded-md bg-white py-3 px-4 text-xs text-gray-800 font-medium transition-opacity duration-300 shadow-[-12px_0px_30px_-4px_rgba(16,24,40,0.08)]"
                        role="tooltip"
                      >
                        <span
                          class="absolute -left-1.5 top-1/2 -z-10 h-3 w-3 border-gray-300 border-b border-l -translate-y-1/2 rotate-45 bg-white"
                        ></span>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="c1"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "장립집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#c1").checked) {
                                document.querySelector("#c").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장립집사all"
                                  ),
                                  "장립집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "장립집사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="c1">장립집사</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="c2"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임장립집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#c2").checked) {
                                document.querySelector("#c").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장립집사all"
                                  ),
                                  "무임장립집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임장립집사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="c2">무임장립집사</label>
                        </div>

                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="c3"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "은퇴장립집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#c3").checked) {
                                document.querySelector("#c").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장립집사all"
                                  ),
                                  "은퇴장립집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "은퇴장립집사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="c3">은퇴장립집사</label>
                        </div>

                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="c4"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "무임은퇴장립집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#c4").checked) {
                                document.querySelector("#c").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "장립집사all"
                                  ),
                                  "무임은퇴장립집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "무임은퇴장립집사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="c4">무임은퇴장립집사</label>
                        </div>
                      </div>
                    </button>

                    <!-- 서리집사 checkbox -->
                    <button
                      class="relative flex items-center text-gray-600 text-sm gap-2 px-3"
                      on:mouseover={() => {
                        document
                          .querySelector("#seori-tooltip")
                          ?.classList.remove("hidden")
                      }}
                      on:mouseleave={() => {
                        document
                          .querySelector("#seori-tooltip")
                          ?.classList.add("hidden")
                      }}
                      on:focus={null}
                    >
                      <input
                        type="checkbox"
                        id="d"
                        checked={jikbunArray.find(
                          (element) => element == "서리집사all"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#d").checked) {
                            document.querySelector("#d1").checked = false

                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => !value.includes("서리집사")
                              ),
                              "서리집사all",
                            ]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "서리집사all"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="d">서리집사</label>
                      <div
                        id="seori-tooltip"
                        class="hidden flex flex-col gap-2 absolute left-16 top-1/2 z-20 ml-3 -translate-y-1/2 border border-gray-300 whitespace-nowrap rounded-md bg-white py-3 px-4 text-xs text-gray-800 font-medium transition-opacity duration-300 shadow-[-12px_0px_30px_-4px_rgba(16,24,40,0.08)]"
                        role="tooltip"
                      >
                        <span
                          class="absolute -left-1.5 top-1/2 -z-10 h-3 w-3 border-gray-300 border-b border-l -translate-y-1/2 rotate-45 bg-white"
                        ></span>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="d1"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "서리집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#d1").checked) {
                                document.querySelector("#d").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "서리집사all"
                                  ),
                                  "서리집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "서리집사all"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="d1">서리집사</label>
                        </div>
                        <div class="flex items-center">
                          <input
                            type="checkbox"
                            id="d2"
                            class="text-xs mr-2"
                            checked={jikbunArray.find(
                              (element) => element == "명예서리집사"
                            ) != undefined}
                            on:change={() => {
                              if (document.querySelector("#d2").checked) {
                                document.querySelector("#d").checked = false
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (item) => item != "서리집사all"
                                  ),
                                  "명예서리집사",
                                ]
                              } else {
                                jikbunArray = [
                                  ...jikbunArray.filter(
                                    (value) => value !== "명예서리집사"
                                  ),
                                ]
                              }
                            }}
                          />
                          <label for="d2">명예서리집사</label>
                        </div>
                      </div>
                    </button>
                    <!-- 권찰 checkbox -->
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="e"
                        checked={jikbunArray.find(
                          (element) => element == "권찰"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#e").checked) {
                            jikbunArray = [...jikbunArray, "권찰"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "권찰"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="e">권찰</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="f"
                        checked={jikbunArray.find(
                          (element) => element == "성도"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#f").checked) {
                            jikbunArray = [...jikbunArray, "성도"]
                          } else {
                            jikbunArray = [
                              ...jikbunArray.filter(
                                (value) => value !== "성도"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="f">성도</label>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <!-- 생년월일 검색 -->
          <div class="flex flex-col w-full justify-center items-center">
            <div class="flex w-full items-center mx-auto text-sm">
              <div
                class="flex w-full bg-gray-50 border-y border-x border-gray-300 focus:outline-0"
              >
                <div class="flex flex-col w-full">
                  <input
                    id="birth-dropdownM"
                    type="checkbox"
                    class="hidden"
                    checked
                    on:change={(e) => {
                      if (e.target.checked) {
                        document
                          .getElementById("birthBoxM")
                          ?.classList.remove("hidden")

                        document
                          .getElementById("birth-downM")
                          ?.classList.add("hidden")
                        document
                          .getElementById("birth-upM")
                          ?.classList.remove("hidden")
                      } else {
                        const checkboxes =
                          document.querySelectorAll("#birthBoxM input")
                        document
                          .getElementById("birthBoxM")
                          ?.classList.add("hidden")
                        document
                          .getElementById("birth-downM")
                          ?.classList.remove("hidden")
                        document
                          .getElementById("birth-upM")
                          ?.classList.add("hidden")
                        checkboxes.forEach((checkbox) => {
                          checkbox.checked = false
                        })
                      }
                    }}
                  />
                  <label
                    class="flex w-full justify-between p-2"
                    for="birth-dropdownM"
                  >
                    <p class="select-none text-gray-400">생년월일</p>
                    <ChevronDown
                      id="birth-downM"
                      class="hidden cursor-pointer"
                    />
                    <ChevronUp id="birth-upM" class="cursor-pointer" />
                  </label>

                  <div
                    id="birthBoxM"
                    class="flex justify-between text-gray-600 border-t border-gray-300 focus:outline-0 px-5 py-2"
                  >
                    <input
                      type="date"
                      class="bg-gray-50 w-[40%] focus:outline-0"
                      value={birthStart}
                      on:input={(e) => {
                        birthStart = e.target.value
                      }}
                    />
                    <span>~</span>
                    <input
                      type="date"
                      class="bg-gray-50 w-[40%] focus:outline-0"
                      value={birthEnd}
                      on:input={(e) => {
                        birthEnd = e.target.value
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          class="bg-gray-50 h-[55px] px-4 py-3 flex flex-row-reverse px-6 gap-2"
        >
          <button
            class="border-gray-300 border flex items-center gap-1 rounded-sm text-xs px-2 py-[0.4rem]"
            on:click={async () => {
              isSearchModalHidden = !isSearchModalHidden
            }}
          >
            <span class="flex items-center">
              <Close class="text-[#F46055]" />
              <p>닫기</p>
            </span>
          </button>
          <button
            type="submit"
            class="flex items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#F46055]"
            on:click={async () => {
              await searchHandler()
              isSearchModalHidden = true
            }}
          >
            <Search scale={16} />
            <span>검색</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>

{#if !data.isGuest}
<div
  class="relative z-10 h-full"
  class:hidden={isExportModalHidden}
  aria-labelledby="modal-title"
  role="dialog"
  aria-modal="true"
>
  <div class="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity" />
  <div class="w-full fixed inset-0 z-10 w-screen">
    <div
      class="h-full flex min-h-full justify-center p-4 text-center items-center"
    >
      <div
        class="sm:h-2/3 h-3/4 sm:max-md:w-2/3 md:w-1/3 w-full relative transform rounded-md bg-white shadow-xl transition-all"
      >
        <div
          class="overflow-scroll h-full min-h-[calc(100%-55px)] bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4"
        >
          <!-- export 항목 선택 -->
          <div class="flex flex-col w-full justify-center items-center mb-4">
            <div class="flex w-full items-center mx-auto">
              <div
                class="flex w-full bg-gray-50 border-y border-x border-gray-300 focus:outline-0"
              >
                <div class="flex flex-col w-full">
                  <label
                    class="flex w-full justify-between p-2"
                    for="dropdownM"
                  >
                    <p class="text-gray-400 text-sm select-none">항목 선택</p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="checkAll"
                        checked={exportFieldList.length == 11}
                        on:change={() => {
                          if (document.querySelector("#checkAll").checked) {
                            exportFieldList = [
                              "이름",
                              "성별",
                              "등록일자",
                              "생년월일",
                              "나이",
                              "직분",
                              "신급",
                              "휴대전화",
                              "소속",
                              "주소",
                              "가족관계",
                            ]
                          } else {
                            exportFieldList = ["이름"]
                          }
                        }}
                      />
                      <label for="checkAll">전체 선택</label>
                    </p>
                  </label>

                  <div
                    id="jikbunM-dropdown"
                    class="grid grid-cols-3 gap-[5px] border-t border-gray-300 focus:outline-0 px-5 py-2"
                  >
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input type="checkbox" id="name" checked disabled />
                      <label for="name">이름</label>
                    </p>

                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="gender"
                        checked={exportFieldList.find(
                          (element) => element == "성별"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#gender").checked) {
                            exportFieldList = [...exportFieldList, "성별"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "성별"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="gender">성별</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="enrolled_at"
                        checked={exportFieldList.find(
                          (element) => element == "등록일자"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#enrolled_at").checked) {
                            exportFieldList = [...exportFieldList, "등록일자"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "등록일자"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="enrolled_at">등록일자</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="birth"
                        checked={exportFieldList.find(
                          (element) => element == "생년월일"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#birth").checked) {
                            exportFieldList = [...exportFieldList, "생년월일"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "생년월일"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="birth">생년월일</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="age"
                        checked={exportFieldList.find(
                          (element) => element == "나이"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#age").checked) {
                            exportFieldList = [...exportFieldList, "나이"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "나이"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="age">나이</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="jikbun"
                        checked={exportFieldList.find(
                          (element) => element == "직분"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#jikbun").checked) {
                            exportFieldList = [...exportFieldList, "직분"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "직분"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="jikbun">직분</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="singeup"
                        checked={exportFieldList.find(
                          (element) => element == "신급"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#singeup").checked) {
                            exportFieldList = [...exportFieldList, "신급"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "신급"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="singeup">신급</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="phone"
                        checked={exportFieldList.find(
                          (element) => element == "휴대전화"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#phone").checked) {
                            exportFieldList = [...exportFieldList, "휴대전화"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "휴대전화"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="phone">휴대전화</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="group"
                        checked={exportFieldList.find(
                          (element) => element == "소속"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#group").checked) {
                            exportFieldList = [...exportFieldList, "소속"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "소속"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="group">소속</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="address"
                        checked={exportFieldList.find(
                          (element) => element == "주소"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#address").checked) {
                            exportFieldList = [...exportFieldList, "주소"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "주소"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="address">주소</label>
                    </p>
                    <p class="flex text-gray-600 text-sm gap-2 px-3">
                      <input
                        type="checkbox"
                        id="family"
                        checked={exportFieldList.find(
                          (element) => element == "가족관계"
                        ) != undefined}
                        on:change={() => {
                          if (document.querySelector("#family").checked) {
                            exportFieldList = [...exportFieldList, "가족관계"]
                          } else {
                            exportFieldList = [
                              ...exportFieldList.filter(
                                (value) => value !== "가족관계"
                              ),
                            ]
                          }
                        }}
                      />
                      <label for="family">가족관계</label>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          class="button_section bg-gray-50 h-[55px] px-4 py-3 flex flex-row-reverse px-6 gap-2"
        >
          <button
            type="button"
            class="border-gray-300 border flex items-center gap-1 rounded-sm text-xs px-2 py-[0.4rem]"
            on:click={() => {
              isExportModalHidden = true
              exportFieldList = ["이름"]
            }}
          >
            <span class="flex items-center">
              <Close class="text-[#237334]" />
              <p>닫기</p>
            </span>
          </button>
          <button
            type="submit"
            class="flex items-center gap-1 rounded-sm text-white text-xs px-2 py-[0.4rem] bg-[#237334]"
            on:click={async () => {
              toast.promise(exportHandler(), {
                loading: "데이터를 불러오는 중입니다...",
                success: `저장할 준비가 되었습니다!`,
                error: "오류가 발생했습니다.",
              })
            }}
          >
            <DocumentExport scale={16} />
            <span>내보내기</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
{/if}
