<script lang="ts">
  import EditableMember from "./EditableMember.svelte"
  import GuestMemberDetail from "./GuestMemberDetail.svelte"
  export let data
</script>

{#if data.isGuest}
  <GuestMemberDetail member={data.seongdo} />
{:else}
  <EditableMember {data} />
{/if}
