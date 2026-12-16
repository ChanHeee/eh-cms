<script lang="ts">
  import { goto } from "$app/navigation"
  import type { GuestMember } from "$lib/interfaces"
  import { getGroupString } from "$lib/utils"
  import { Close } from "carbon-icons-svelte"

  export let member: GuestMember

  $: [address, ...detailParts] = (member.address ?? "").split(",")
  $: [detailAddress, neighborhood] = detailParts.join(",").split(" (")
  $: displayAddress = neighborhood ? `${address} (${neighborhood}` : address

  $: fields = [
    ["이름 / 성별", [member.name, member.gender].filter(Boolean).join(" / ")],
    ["등록일자", member.enrolled_at],
    ["생일 / 나이", [member.birth, member.age ? `${member.age} 세` : ""].filter(Boolean).join(" / ")],
    ["휴대전화", member.phone],
    ["직분 / 신급", [member.jikbun, member.singeup].filter(Boolean).join(" / ")],
    ["소속", getGroupString(member.group1, member.group2)],
  ]
</script>

<div id="content" class="flex w-full flex-col overflow-auto bg-white px-6 sm:px-16">
  <div class="w-full max-w-3xl pb-6 pt-8">
    <div class="mb-2 flex items-start justify-between gap-4">
      <h1 class="text-lg font-medium">{member.name} {member.jikbun ?? ""}</h1>
      <button
        type="button"
        class="flex h-8 items-center rounded-sm border border-gray-300 px-2 text-xs"
        on:click={() => goto("/seongdos")}
      >
        <Close class="text-[#F46055]" /> 닫기
      </button>
    </div>
    <div class="flex flex-wrap items-start gap-3 sm:flex-nowrap">
      <img
        class="h-[7.5rem] w-[7.5rem] border border-gray-300 object-cover"
        src={member.avatar || "/avatar.png"}
        alt="성도 사진"
      />
      <dl class="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        {#each fields as [label, value]}
          <div class="flex min-h-8 border border-gray-300 bg-gray-50 text-sm">
            <dt class="flex w-24 shrink-0 items-center bg-[#B0B1B0] px-2 text-white">{label}</dt>
            <dd class="my-auto min-w-0 break-words px-2 py-1">{value ?? ""}</dd>
          </div>
        {/each}
      </dl>
    </div>
    <dl class="mt-3 grid gap-3">
      {#each [["주소", displayAddress], ["상세주소", detailAddress?.trim()]] as [label, value]}
        <div class="flex min-h-8 border border-gray-300 bg-gray-50 text-sm">
          <dt class="flex w-24 shrink-0 items-center bg-[#B0B1B0] px-2 text-white">{label}</dt>
          <dd class="my-auto min-w-0 break-words px-2 py-1">{value ?? ""}</dd>
        </div>
      {/each}
    </dl>
  </div>
</div>
