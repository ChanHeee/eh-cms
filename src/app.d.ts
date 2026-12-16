// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
  namespace App {
    interface PageData {
      flash?: { type: "success" | "error"; message: string }
    }
    // interface Error {}
    interface Locals {
      token?: string
      allowedGroup: string[]
      isGuest?: boolean
    }
    // interface PageData {}
    // interface Platform {}
  }
}

export {}
