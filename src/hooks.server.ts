import { env } from "$env/dynamic/private"
import { JWT_SECRET } from "$lib/env"
import { error, redirect, type Handle, type HandleFetch } from "@sveltejs/kit"
import jwt from "jsonwebtoken"

const guestPages = new Set(["/(pc)", "/(pc)/seongdos", "/(pc)/seongdos/[name]"])
const guestApis = new Set(["/api/seongdos", "/api/seongdos/[name]"])

export const handle: Handle = async ({ event, resolve }) => {
  const { cookies, request, route } = event
  const token = cookies.get("token") || request.headers.get("authorization")
  const routeId = route.id ?? ""
  const isApi = routeId.startsWith("/api/")
  event.locals.allowedGroup = []
  if (routeId === "/api/users/login" || routeId === "/login") {
    return resolve(event)
  }

  if (routeId === "/api/v2/cron/updateAge") {
    const isCron = env.CRON_SECRET &&
      request.headers.get("authorization") === `Bearer ${env.CRON_SECRET}`
    if (isCron && request.method === "GET") return resolve(event)
    throw error(token ? 403 : 401, "접근 권한이 없습니다.")
  }

  if (JWT_SECRET && token) {
    try {
      const claims = jwt.verify(token, JWT_SECRET)
      if (typeof claims === "object" && Array.isArray(claims.allowedGroup)) {
        event.locals.token = token
        event.locals.allowedGroup = claims.allowedGroup
        event.locals.isGuest = claims.allowedGroup.includes("게스트")
      }
    } catch {
      // An expired or invalid token is handled like a missing session.
    }
  }

  if ((isApi || routeId.startsWith("/(pc)")) && !event.locals.token) {
    if (isApi) throw error(401, "로그인이 필요합니다.")
    throw redirect(302, "/login")
  }

  if (event.locals.token) {
    request.headers.set("authorization", event.locals.token)
  }

  if (event.locals.isGuest) {
    const isRead = request.method === "GET" || request.method === "HEAD"
    const allowed = isApi ? guestApis.has(routeId) : guestPages.has(routeId)
    if (!isRead || !allowed) {
      if (isApi || !isRead) throw error(403, "접근 권한이 없습니다.")
      throw redirect(303, "/seongdos")
    }
    event.setHeaders({ "cache-control": "private, no-store" })
  }

  if (routeId === "/api/users" && !event.locals.allowedGroup.includes("전체")) {
    throw error(403, "접근 권한이 없습니다.")
  }

  return resolve(event)
}

export const handleFetch: HandleFetch = ({ request, fetch, event }) => {
  if (new URL(request.url).origin === event.url.origin && event.locals.token) {
    request.headers.set("authorization", event.locals.token)
  }
  return fetch(request)
}
