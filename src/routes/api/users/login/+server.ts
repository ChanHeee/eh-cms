import { JWT_SECRET } from "$lib/env"
import { User } from "$lib/models/User"

import { json } from "@sveltejs/kit"
import jwt from "jsonwebtoken"

/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
  if (!JWT_SECRET) return json({ success: false }, { status: 503 })

  const { name, password } = await request.json()

  const user = await User.findOne({
    name,
  })

  if (user && (await user.matchPassword(password))) {
    return json({
      success: true,
      token: jwt.sign(
        {
          id: user._id,
          name: user.name,
          allowedGroup: user.allowedGroup,
        },
        JWT_SECRET,
        {
          expiresIn: "60m",
        }
      ),
    })
  } else {
    return json({ success: false, message: "fail to login" })
  }
}
