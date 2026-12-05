import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (!/^[a-f0-9]{64}$/.test(request.cookies.get("jp_session")?.value ?? "")) {
    const token = crypto.randomUUID() + crypto.randomUUID();
    response.cookies.set("jp_session", token.replaceAll("-", ""), {
      httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:",
      path: "/", maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

export const config = { matcher: ["/"] };
