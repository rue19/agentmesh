import { NextRequest, NextResponse } from "next/server";
import { createJob } from "~~/lib/jobs/store";
import { Orchestrator } from "~~/lib/orchestrator";

export async function POST(req: NextRequest) {
  try {
    const { query, userAddress, permissionContext } = await req.json();

    if (!query || query.length > 500) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const job = createJob({ query, userAddress, permissionContext });
    const orchestrator = new Orchestrator();

    // Start research in background
    setTimeout(() => {
      orchestrator.research(job.id, query, permissionContext);
    }, 0);

    return NextResponse.json({ jobId: job.id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
