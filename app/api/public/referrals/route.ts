import { NextRequest } from "next/server";

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api/v1";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Forward to backend public referrals endpoint
    const backendRes = await fetch(`${BASE_URL}/public/referrals/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return Response.json(
        { error: data.error?.message || data.message || "Failed to submit referral" },
        { status: backendRes.status },
      );
    }

    return Response.json(data.data ?? data, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Internal error occurred" },
      { status: 500 },
    );
  }
}
